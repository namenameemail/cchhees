import { createChannelDebugLog, formatDebugCoord, formatDebugTime, isDebugEnabled } from '../channelDebugLog'
import { isProfilerPanelChannel, profiler, profileDebug } from '../profiler'
import { CellCoord } from './types/coords'
import {
    DisplaceFigureActionParams,
    GameAction,
    GameActionType,
    FigureEventType,
    SetSelfStateActionParams,
    SpawnFigureActionParams,
    SpawnFigureNearbyActionParams,
    MoveToCellActionParams,
} from './types/events'
import { FigurePlacement } from './types/figures'
import { resolvePlacementStateIndex } from './figureView'
import type { FigureMoveDebugInfo } from './moveDebug/figureMoveDebugInfo'
import { formatFigureMoveDebugBrief } from './moveDebug/figureMoveDebugInfo'

const MAX_CONSOLE_LINES = 200
const MAX_MOVE_EVENTS = 200
const CONSOLE_PREFIX = '[moves] '

const channelLog = createChannelDebugLog({
    channel: 'moves',
    consolePrefix: CONSOLE_PREFIX,
    maxConsoleLines: MAX_CONSOLE_LINES,
    profileDebugMaxChars: 160,
})

let moveSeq = 0

export type GameMovesDebugEvent = {
    at: number
    moveSeq: number
    text: string
    nested: boolean
    depth: number
    data?: Record<string, unknown>
}

const moveEvents: GameMovesDebugEvent[] = []
let moveEventsSnapshot: GameMovesDebugEvent[] = []
const moveEventsListeners = new Set<() => void>()

// Cascade depth reconstruction: a DISPLACE entry stores the depth of its
// children by (instance, from, to); when the flat queue later processes the
// item spawned by that displacement, the depth is restored so displacements
// it triggers are logged one level deeper than their parent.
let cascadeDepth = 1
const childDepthByKey = new Map<string, number>()

function displaceKey(placement: FigurePlacement, from: CellCoord, to: CellCoord): string {
    return `${placement.instanceId}|${from.i},${from.j}|${to.i},${to.j}`
}

function rememberChildDepth(placement: FigurePlacement, from: CellCoord, to: CellCoord): void {
    if (!isDebugEnabled()) {
        return
    }

    childDepthByKey.set(displaceKey(placement, from, to), cascadeDepth + 1)
}

function restoreCascadeDepth(placement: FigurePlacement, from: CellCoord, to: CellCoord): void {
    if (!isDebugEnabled()) {
        return
    }

    cascadeDepth = childDepthByKey.get(displaceKey(placement, from, to)) ?? 1
}

function formatPlacement(placement: FigurePlacement | undefined): string {
    if (!placement) {
        return '—'
    }

    const shortId = placement.instanceId.slice(0, 8)

    return `${placement.figureId}#${resolvePlacementStateIndex(placement)}@${shortId}`
}

function formatAction(action: GameAction): string {
    switch (action.type) {
        case GameActionType.spawnFigure: {
            const params = action.params as SpawnFigureActionParams
            return `spawnFigure ${params.figureId}@${params.x},${params.y}#${params.stateIndex ?? 0}`
        }
        case GameActionType.spawnFigureNearby: {
            const params = action.params as SpawnFigureNearbyActionParams
            return `spawnFigureNearby ${params.figureId}@${params.dx},${params.dy}#${params.stateIndex ?? 0}`
        }
        case GameActionType.setSelfState: {
            const params = action.params as SetSelfStateActionParams
            return `setSelfState → ${params.stateIndex}`
        }
        case GameActionType.setOtherState: {
            const params = action.params as SetSelfStateActionParams
            return `setOtherState → ${params.stateIndex}`
        }
        case GameActionType.moveToCell: {
            const params = action.params as MoveToCellActionParams
            return `moveToCell @${params.x},${params.y}`
        }
        case GameActionType.moveToTray:
            return 'moveToTray'
        case GameActionType.displaceFigure: {
            const params = action.params as DisplaceFigureActionParams
            return `displaceFigure Δ(${params.dx},${params.dy})`
        }
        default:
            return String(action.type)
    }
}

function formatActions(actions: GameAction[]): string {
    if (actions.length === 0) {
        return '—'
    }

    return actions.map(formatAction).join('; ')
}

function append(text: string, meta?: Record<string, unknown>, nested = false): void {
    if (!isDebugEnabled()) {
        return
    }

    const prefix = nested ? `  #${moveSeq} ` : `#${moveSeq} `
    const line = `${CONSOLE_PREFIX}${formatDebugTime()}  ${prefix}${text}`

    moveEvents.push({
        at: Date.now(),
        moveSeq,
        text,
        nested,
        depth: nested ? cascadeDepth : 0,
        data: meta,
    })

    if (moveEvents.length > MAX_MOVE_EVENTS) {
        moveEvents.splice(0, moveEvents.length - MAX_MOVE_EVENTS)
    }

    moveEventsSnapshot = [...moveEvents]
    moveEventsListeners.forEach(listener => listener())

    console.log(line)

    if (isProfilerPanelChannel('moves')) {
        profiler.appendPanelText('console', line)
        channelLog.trimConsoleLines()
    }
    profileDebug('moves', text.slice(0, 160), { moveSeq, ...meta })

    if (profiler.isRecording) {
        profiler.log(`moves ${prefix}${text}`, { moveSeq, ...meta })
        profiler.flushLatest('moves')
    }
}

export const gameMovesDebugLog = {
    moveStart(input: {
        from: CellCoord
        to: CellCoord
        actor: FigurePlacement
        target?: FigurePlacement
        swapOnEat: boolean
        actorFigure?: FigureMoveDebugInfo
        targetFigure?: FigureMoveDebugInfo
    }): void {
        if (!isDebugEnabled()) {
            return
        }

        moveSeq += 1
        cascadeDepth = 1
        childDepthByKey.clear()

        const targetPart = input.target
            ? ` steppedOn=${formatPlacement(input.target)}`
            : ''
        const swapPart = input.swapOnEat ? ' swap' : ''
        const actorConfigPart = input.actorFigure
            ? ` {${formatFigureMoveDebugBrief(input.actorFigure)}}`
            : ''

        append(
            `MOVE ${formatPlacement(input.actor)} ${formatDebugCoord(input.from)}→${formatDebugCoord(input.to)}${targetPart}${swapPart}${actorConfigPart}`,
            {
                kind: 'move',
                from: input.from,
                to: input.to,
                actor: input.actor,
                target: input.target,
                swapOnEat: input.swapOnEat,
                actorFigure: input.actorFigure,
                targetFigure: input.targetFigure,
            },
        )
    },

    steppedOnQueue(input: {
        stepper: FigurePlacement
        stepperCoord: CellCoord
        stepperOrigin?: CellCoord
        target: FigurePlacement
        targetCoord: CellCoord
        cause: 'manual' | 'displacement'
    }): void {
        restoreCascadeDepth(input.stepper, input.stepperOrigin ?? input.stepperCoord, input.targetCoord)
        append(
            `QUEUE steppedOn stepper=${formatPlacement(input.stepper)}@${formatDebugCoord(input.stepperCoord)} `
            + `target=${formatPlacement(input.target)}@${formatDebugCoord(input.targetCoord)} cause=${input.cause}`,
            { kind: 'queue-steppedOn', ...input },
            true,
        )
    },

    leaveBoardQueue(input: {
        placement: FigurePlacement
        fromCoord: CellCoord
        displaceParams?: DisplaceFigureActionParams
    }): void {
        restoreCascadeDepth(input.placement, input.fromCoord, input.fromCoord)
        const displacePart = input.displaceParams
            ? ` ${formatAction({ type: GameActionType.displaceFigure, params: input.displaceParams })}`
            : ''

        append(
            `QUEUE leaveBoard ${formatPlacement(input.placement)}@${formatDebugCoord(input.fromCoord)}${displacePart}`,
            { kind: 'queue-leaveBoard', ...input },
            true,
        )
    },

    placeQueue(input: {
        placement: FigurePlacement
        coord: CellCoord
    }): void {
        append(
            `QUEUE place ${formatPlacement(input.placement)}@${formatDebugCoord(input.coord)}`,
            { kind: 'queue-place', ...input },
            true,
        )
    },

    displacedQueue(input: {
        placement: FigurePlacement
        fromCoord: CellCoord
        toCoord: CellCoord
        cause: 'manual' | 'displacement'
    }): void {
        restoreCascadeDepth(input.placement, input.fromCoord, input.toCoord)
        append(
            `QUEUE displaced ${formatPlacement(input.placement)} ${formatDebugCoord(input.fromCoord)}→${formatDebugCoord(input.toCoord)} cause=${input.cause}`,
            { kind: 'queue-displaced', ...input },
            true,
        )
    },

    eventMatched(input: {
        eventType: string
        ownerFigureId: string
        ruleId: string
        actions: GameAction[]
        fallback?: boolean
        context?: string
    }): void {
        const fallbackPart = input.fallback ? ' (fallback)' : ''
        const contextPart = input.context ? ` · ${input.context}` : ''

        append(
            `EVENT ${input.eventType} owner=${input.ownerFigureId} rule=${input.ruleId.slice(0, 8)}${fallbackPart}${contextPart}`
            + ` → ${formatActions(input.actions)}`,
            { kind: 'event', ...input },
            true,
        )
    },

    actionApplied(input: {
        action: GameAction
        subject?: string
    }): void {
        const subjectPart = input.subject ? ` · ${input.subject}` : ''

        append(
            `ACTION ${formatAction(input.action)}${subjectPart}`,
            { kind: 'action', action: input.action, subject: input.subject },
            true,
        )
    },

    displace(input: {
        placement: FigurePlacement
        from: CellCoord
        to: CellCoord
        params: DisplaceFigureActionParams
        wrapped?: boolean
        blocked?: boolean
        offBoard?: boolean
        ownerFigureId?: string
        eventType?: FigureEventType
    }): void {
        rememberChildDepth(input.placement, input.from, input.to)
        const modePart = input.wrapped ? ' wrap' : ''
        const blockedPart = input.blocked ? ' blocked→queue' : ''
        const offBoardPart = input.offBoard ? ' off-board' : ''
        const toPart = input.offBoard ? '→off-board' : `→${formatDebugCoord(input.to)}`

        append(
            `DISPLACE ${formatPlacement(input.placement)} ${formatDebugCoord(input.from)}${toPart} `
            + `Δ(${input.params.dx},${input.params.dy})${modePart}${blockedPart}${offBoardPart}`,
            { kind: 'displace', ...input },
            true,
        )
    },

    figureEvent(input: {
        eventType: string
        ownerFigureId: string
        ruleId: string
        actions: GameAction[]
        areaAnchor?: CellCoord
    }): void {
        const anchorPart = input.areaAnchor ? ` anchor=${formatDebugCoord(input.areaAnchor)}` : ''

        append(
            `EVENT ${input.eventType} owner=${input.ownerFigureId} rule=${input.ruleId.slice(0, 8)}${anchorPart}`
            + ` → ${formatActions(input.actions)}`,
            { kind: 'figure-event', ...input },
            true,
        )
    },
}

export function getGameMovesDebugEvents(): GameMovesDebugEvent[] {
    return [...moveEvents]
}

export function getGameMovesDebugEventsSnapshot(): GameMovesDebugEvent[] {
    return moveEventsSnapshot
}

export function subscribeGameMovesDebugEvents(listener: () => void): () => void {
    moveEventsListeners.add(listener)
    return () => {
        moveEventsListeners.delete(listener)
    }
}

export function getGameMovesDebugMoveSeq(): number {
    return moveSeq
}
