import { describe, expect, it } from 'vitest'
import { normalizeFigureEventRule } from './figureView'
import { FigureEventConditionType, FigureEventType, PersistedFigureEventRule } from './types/events'
import { FIGURE_SUBJECT_MOVED } from './figureFilter'

const movedSubject = {
    entries: [{ figureId: FIGURE_SUBJECT_MOVED }],
    matchMode: 'any' as const,
}

describe('normalizeFigureEventRule — inBoardArea self-upgrade', () => {
    it('upgrades a project saved before the rect->cells rework ({x1,y1,x2,y2}) to cells', () => {
        const rule = normalizeFigureEventRule({
            id: 'r1',
            type: FigureEventType.onMove,
            params: { cause: 'any' },
            conditions: [{
                subject: movedSubject,
                type: FigureEventConditionType.inBoardArea,
                params: { x1: 1, y1: 1, x2: 2, y2: 1 },
            }],
            actions: [],
        } as unknown as PersistedFigureEventRule)

        expect(rule?.conditions[0]?.params).toEqual({
            cells: [{ x: 1, y: 1 }, { x: 2, y: 1 }],
            movePhase: 'after',
        })
    })

    it('normalizes an already-cells-based condition as-is (dedup/sort)', () => {
        const rule = normalizeFigureEventRule({
            id: 'r2',
            type: FigureEventType.onMove,
            params: { cause: 'any' },
            conditions: [{
                subject: movedSubject,
                type: FigureEventConditionType.inBoardArea,
                params: { cells: [{ x: 2, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 1 }], movePhase: 'before' },
            }],
            actions: [],
        } as unknown as PersistedFigureEventRule)

        expect(rule?.conditions[0]?.params).toEqual({
            cells: [{ x: 1, y: 1 }, { x: 2, y: 1 }],
            movePhase: 'before',
        })
    })

    it('keeps the condition with an empty cells array instead of dropping it — the picker legitimately starts empty', () => {
        const rule = normalizeFigureEventRule({
            id: 'r3',
            type: FigureEventType.onMove,
            params: { cause: 'any' },
            conditions: [{
                subject: movedSubject,
                type: FigureEventConditionType.inBoardArea,
                params: { cells: [], movePhase: 'after' },
            }],
            actions: [],
        } as unknown as PersistedFigureEventRule)

        expect(rule?.conditions).toEqual([{
            subject: movedSubject,
            type: FigureEventConditionType.inBoardArea,
            params: { cells: [], movePhase: 'after' },
        }])
    })
})
