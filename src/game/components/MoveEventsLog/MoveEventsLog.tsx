import React, { FC, ReactNode, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import cn from 'classnames'

import {
    GameMovesDebugEvent,
    getGameMovesDebugEventsSnapshot,
    subscribeGameMovesDebugEvents,
} from '../../gameMovesDebugLog'
import { saveGameMovesLogToProfiling } from '../../moveDebug/moveDebugLogExport'
import { useGameContext } from '../../context'
import { formatDebugCoord } from '../../../channelDebugLog'
import {
    getFigureSymbol,
    resolveFigureViewParams,
    resolvePlacementStateIndex,
} from '../../figureView'
import { CellCoord } from '../../types/coords'
import { FigurePlacement } from '../../types/figures'
import { DisplaceFigureActionParams } from '../../types/events'
import styles from './MoveEventsLog.module.css'

const VISIBLE_KINDS = new Set(['move', 'displace'])

type MoveEventData = {
    from: CellCoord
    to: CellCoord
    actor: FigurePlacement
    target?: FigurePlacement
    swapOnEat?: boolean
}

type DisplaceEventData = {
    placement: FigurePlacement
    from: CellCoord
    to: CellCoord
    params: DisplaceFigureActionParams
    wrapped?: boolean
    blocked?: boolean
    offBoard?: boolean
}

export const MoveEventsLog: FC = () => {
    const { state: { figureCatalog } } = useGameContext()
    const events = useSyncExternalStore(subscribeGameMovesDebugEvents, getGameMovesDebugEventsSnapshot)
    const scrollRef = useRef<HTMLDivElement>(null)
    const [saveStatus, setSaveStatus] = useState<string | null>(null)

    const visibleEvents = useMemo(
        () => events.filter(event => VISIBLE_KINDS.has(String(event.data?.kind))),
        [events],
    )

    useEffect(() => {
        const node = scrollRef.current
        if (node) {
            node.scrollTop = node.scrollHeight
        }
    }, [visibleEvents.length])

    const handleSaveLog = useCallback(async () => {
        const result = await saveGameMovesLogToProfiling(events)

        if (result.ok) {
            setSaveStatus(result.path ?? 'saved')
        } else {
            setSaveStatus(result.error ?? 'failed')
        }

        window.setTimeout(() => setSaveStatus(null), 2500)
    }, [events])

    const renderFigure = (placement: FigurePlacement): ReactNode => {
        const viewParams = resolveFigureViewParams(
            placement.figureId,
            figureCatalog,
            resolvePlacementStateIndex(placement),
        )

        return (
            <span className={styles.figure} title={placement.figureId}>
                {getFigureSymbol(placement.figureId, viewParams)}
            </span>
        )
    }

    const renderEventText = (event: GameMovesDebugEvent): ReactNode => {
        const kind = event.data?.kind

        if (kind === 'move') {
            const data = event.data as unknown as MoveEventData

            return (
                <>
                    {renderFigure(data.actor)}
                    {' '}
                    {formatDebugCoord(data.from)}→{formatDebugCoord(data.to)}
                    {data.target && <> ест {renderFigure(data.target)}</>}
                    {data.swapOnEat && ' swap'}
                </>
            )
        }

        if (kind === 'displace') {
            const data = event.data as unknown as DisplaceEventData

            return (
                <>
                    {renderFigure(data.placement)}
                    {' '}
                    {formatDebugCoord(data.from)}→{data.offBoard ? 'за доску' : formatDebugCoord(data.to)}
                    {' '}
                    Δ({data.params.dx},{data.params.dy})
                    {data.wrapped && ' wrap'}
                    {data.blocked && ' blocked→queue'}
                </>
            )
        }

        return event.text
    }

    return (
        <div className={styles.root}>
            <div className={styles.header}>
                <h3 className={styles.title}>Лог</h3>
                <button
                    type="button"
                    className={styles.saveButton}
                    disabled={events.length === 0}
                    title="Сохранить в profiling/move_events_log.log (с отступами по depth)"
                    onClick={() => { void handleSaveLog() }}
                >
                    Save log
                </button>
                {saveStatus && (
                    <span className={styles.saveStatus}>{saveStatus}</span>
                )}
            </div>

            <div ref={scrollRef} className={styles.scroll}>
                {visibleEvents.length === 0 && (
                    <p className={styles.entry}>Пока нет ходов.</p>
                )}
                {visibleEvents.map((event: GameMovesDebugEvent, index) => (
                    <p
                        key={`${event.at}-${index}`}
                        className={cn(styles.entry, event.nested && styles.entryNested)}
                        style={event.depth > 0 ? { marginLeft: event.depth * 14 } : undefined}
                    >
                        {!event.nested && <span className={styles.moveSeq}>#{event.moveSeq} </span>}
                        {renderEventText(event)}
                    </p>
                ))}
            </div>
        </div>
    )
}
