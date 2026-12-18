import { describe, expect, it } from 'vitest'
import type { GameMovesDebugEvent } from '../gameMovesDebugLog'
import { formatGameMovesLogExport, formatMoveDebugLogExport } from './moveDebugLogExport'
import type { MoveDebugLogEntry } from './moveDebugSessionLog'

function entry(
    level: MoveDebugLogEntry['level'],
    message: string,
    detail?: unknown,
): MoveDebugLogEntry {
    return {
        id: '1',
        time: '12:00:00.000',
        level,
        message,
        detail,
    }
}

describe('formatMoveDebugLogExport', () => {
    it('indents nested moves by cascade depth', () => {
        const text = formatMoveDebugLogExport([
            entry('info', 'Move start'),
            entry('chain', '[moves] #1 MOVE pawn', { depth: 0 }),
            entry('chain', '[moves]   #1 QUEUE steppedOn', { depth: 1 }),
            entry('chain', '[moves]     #1 DISPLACE rook', { depth: 2 }),
        ])

        expect(text).toContain('[moves] #1 MOVE pawn')
        expect(text).toContain('  [moves] #1 QUEUE steppedOn')
        expect(text).toContain('    [moves] #1 DISPLACE rook')
    })

    it('indents events and actions under current moves depth', () => {
        const text = formatMoveDebugLogExport([
            entry('chain', '[moves] #1 MOVE pawn', { depth: 0 }),
            entry('chain', '[moves]   #1 EVENT onMove', { depth: 1 }),
            entry('chain', '[events] runtime-trigger rule=abc', {}),
            entry('chain', '[actions] apply result=applied', {}),
        ])

        expect(text).toContain('  [moves] #1 EVENT onMove')
        expect(text).toContain('    [events] runtime-trigger rule=abc')
        expect(text).toContain('    [actions] apply result=applied')
    })
})

describe('formatGameMovesLogExport', () => {
    it('indents nested displace by depth', () => {
        const events: GameMovesDebugEvent[] = [
            {
                at: 1,
                moveSeq: 1,
                text: 'MOVE pawn',
                nested: false,
                depth: 0,
                data: { kind: 'move' },
            },
            {
                at: 2,
                moveSeq: 1,
                text: 'DISPLACE rook',
                nested: true,
                depth: 1,
                data: { kind: 'displace' },
            },
        ]

        const text = formatGameMovesLogExport(events)

        expect(text).toContain('#1 MOVE pawn')
        expect(text).toContain('  DISPLACE rook')
        expect(text).toContain('## Full moves channel')
    })
})
