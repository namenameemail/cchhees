import { profiler } from '../../profiler'
import type { GameMovesDebugEvent } from '../gameMovesDebugLog'
import type { FigureBoardCompareResult } from './compareFigureBoards'
import type { MoveDebugLogEntry } from './moveDebugSessionLog'
import { collectProfilerGameplayLines } from './moveDebugSessionLog'

export const MOVE_DEBUG_LOG_FILE = 'move_debug_log'
export const MOVE_EVENTS_LOG_FILE = 'move_events_log'

const INDENT = '  '

export interface MoveDebugLogSaveResult {
    ok: boolean
    path?: string
    error?: string
}

interface ChainEntryParts {
    channel: string
    summary: string
}

function parseChainEntryMessage(message: string): ChainEntryParts | null {
    const match = message.match(/^\[([^\]]+)\]\s*(.*)$/)

    if (!match) {
        return null
    }

    return {
        channel: match[1],
        summary: match[2],
    }
}

function resolveMovesDepth(detail: unknown, summary: string): number {
    if (detail && typeof detail === 'object' && 'depth' in detail) {
        const depth = (detail as { depth?: unknown }).depth

        if (typeof depth === 'number' && Number.isFinite(depth)) {
            return Math.max(0, Math.trunc(depth))
        }
    }

    return summary.startsWith('  ') ? 1 : 0
}

function formatDetailBlock(detail: unknown, baseDepth: number): string[] {
    if (detail === undefined) {
        return []
    }

    let serialized: string

    try {
        serialized = JSON.stringify(detail, null, 2)
    } catch {
        serialized = String(detail)
    }

    const detailIndent = INDENT.repeat(baseDepth + 1)

    return serialized
        .split('\n')
        .map(line => `${detailIndent}${line}`)
}

function formatChainEntryLine(
    entry: MoveDebugLogEntry,
    cascadeDepth: number,
): { line: string; nextCascadeDepth: number } {
    const parts = parseChainEntryMessage(entry.message)

    if (!parts) {
        return {
            line: `[${entry.time}] ${entry.message}`,
            nextCascadeDepth: cascadeDepth,
        }
    }

    if (parts.channel === 'moves') {
        const depth = resolveMovesDepth(entry.detail, parts.summary)
        const summary = parts.summary.trimStart()

        return {
            line: `${INDENT.repeat(depth)}[moves] ${summary}`,
            nextCascadeDepth: depth,
        }
    }

    const childDepth = Math.max(1, cascadeDepth + 1)

    return {
        line: `${INDENT.repeat(childDepth)}[${parts.channel}] ${parts.summary}`,
        nextCascadeDepth: cascadeDepth,
    }
}

export function formatMoveDebugLogExport(
    entries: MoveDebugLogEntry[],
    compareResult?: FigureBoardCompareResult | null,
): string {
    const lines: string[] = [
        '# Move debug panel log',
        `# savedAt: ${new Date().toISOString()}`,
        `# entries: ${entries.length}`,
        '#',
        '# Indentation:',
        '#   depth 0 — top-level move',
        '#   depth 1+ — nested queue/displace cascade (matches gameMovesDebugLog cascadeDepth)',
        '#   [events]/[actions] — one level deeper than the current [moves] cascade depth',
        '',
        '## Panel log',
    ]

    let cascadeDepth = 0

    for (const entry of entries) {
        if (entry.level === 'chain') {
            const parts = parseChainEntryMessage(entry.message)
            const { line, nextCascadeDepth } = formatChainEntryLine(entry, cascadeDepth)
            const detailDepth = parts?.channel === 'moves'
                ? resolveMovesDepth(entry.detail, parts.summary)
                : Math.max(1, cascadeDepth + 1)

            lines.push(line)
            cascadeDepth = nextCascadeDepth
            lines.push(...formatDetailBlock(entry.detail, detailDepth))
            continue
        }

        lines.push(`[${entry.level}] [${entry.time}] ${entry.message}`)
        lines.push(...formatDetailBlock(entry.detail, 0))
    }

    const profilerLines = collectProfilerGameplayLines(200)
        .map(entry => entry.message)

    if (profilerLines.length > 0) {
        lines.push('', '## Profiler console (gameplay channels)')
        lines.push(...profilerLines)
    }

    if (compareResult) {
        lines.push('', '## Compare result')
        lines.push(compareResult.match
            ? 'match: true'
            : `match: false · mismatches: ${compareResult.mismatches.length}`)
    }

    return `${lines.join('\n')}\n`
}

const PANEL_VISIBLE_KINDS = new Set(['move', 'displace'])

function formatGameMovesEventLine(event: GameMovesDebugEvent, showMoveSeq: boolean): string {
    const depthIndent = INDENT.repeat(Math.max(0, event.depth))
    const moveSeqPart = showMoveSeq && !event.nested ? `#${event.moveSeq} ` : ''

    return `${depthIndent}${moveSeqPart}${event.text}`
}

export function formatGameMovesLogExport(events: GameMovesDebugEvent[]): string {
    const panelEvents = events.filter(event => PANEL_VISIBLE_KINDS.has(String(event.data?.kind)))
    const lines: string[] = [
        '# Move events log (панель «лог»)',
        `# savedAt: ${new Date().toISOString()}`,
        `# events: ${events.length} (panel-visible: ${panelEvents.length})`,
        '#',
        '# Indentation: 2 spaces per cascade depth (marginLeft in UI = depth × 14px)',
        '# Top-level move: depth 0, nested queue/displace: depth 1+',
        '',
        '## Panel view (move + displace)',
    ]

    if (panelEvents.length === 0) {
        lines.push('(пока нет ходов)')
    } else {
        for (const event of panelEvents) {
            lines.push(formatGameMovesEventLine(event, true))
        }
    }

    lines.push('', '## Full moves channel (all kinds, with depth)')
    if (events.length === 0) {
        lines.push('(empty)')
    } else {
        for (const event of events) {
            const kind = event.data?.kind ? ` [${String(event.data.kind)}]` : ''
            lines.push(`${formatGameMovesEventLine(event, true)}${kind}`)
        }
    }

    const profilerLines = collectProfilerGameplayLines(200)
        .map(entry => entry.message)

    if (profilerLines.length > 0) {
        lines.push('', '## Profiler console (gameplay channels)')
        lines.push(...profilerLines)
    }

    return `${lines.join('\n')}\n`
}

async function persistProfilingLogFile(
    fileName: string,
    content: string,
): Promise<MoveDebugLogSaveResult> {
    if (!import.meta.env.DEV) {
        return { ok: false, error: 'not DEV build' }
    }

    if (!profiler.config.isDev) {
        return { ok: false, error: 'profiler.config.isDev is false' }
    }

    try {
        const response = await fetch(profiler.config.panelSaveEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fileName, content }),
        })

        if (!response.ok) {
            const text = await response.text()
            throw new Error(text || `Log save failed: ${response.status} ${response.statusText}`)
        }

        const result = await response.json() as { path: string }
        return { ok: true, path: result.path }
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        return { ok: false, error: message }
    }
}

export async function saveGameMovesLogToProfiling(
    events: GameMovesDebugEvent[],
): Promise<MoveDebugLogSaveResult> {
    if (events.length === 0) {
        return { ok: false, error: 'log is empty' }
    }

    return persistProfilingLogFile(MOVE_EVENTS_LOG_FILE, formatGameMovesLogExport(events))
}

export async function saveMoveDebugLogToProfiling(
    entries: MoveDebugLogEntry[],
    compareResult?: FigureBoardCompareResult | null,
): Promise<MoveDebugLogSaveResult> {
    if (entries.length === 0) {
        return { ok: false, error: 'log is empty' }
    }

    const content = formatMoveDebugLogExport(entries, compareResult)
    return persistProfilingLogFile(MOVE_DEBUG_LOG_FILE, content)
}
