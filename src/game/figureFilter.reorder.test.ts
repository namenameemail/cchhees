import { describe, expect, it } from 'vitest'
import {
    FIGURE_SUBJECT_MOVED,
    canonicalizeConditionSubjectEntries,
    reorderConditionSubjectEntries,
} from './figureFilter'
import { createFigurePlacement } from './figureView'
import { resolveSubjectInstances } from './events/conditions/resolveSubject'

describe('reorderConditionSubjectEntries', () => {
    const moved = { figureId: FIGURE_SUBJECT_MOVED }
    const king = { figureId: 'king' as const }
    const rook = { figureId: 'rook' as const }

    it('moves entry from higher index to lower', () => {
        expect(reorderConditionSubjectEntries([moved, king, rook], 2, 0)).toEqual([
            rook,
            moved,
            king,
        ])
    })

    it('moves entry from lower index to higher', () => {
        expect(reorderConditionSubjectEntries([moved, king, rook], 0, 2)).toEqual([
            king,
            rook,
            moved,
        ])
    })

    it('returns same array when from equals to', () => {
        const entries = [moved, king, rook]

        expect(reorderConditionSubjectEntries(entries, 1, 1)).toBe(entries)
    })

    it('clamps out-of-range indices', () => {
        expect(reorderConditionSubjectEntries([moved, king], -1, 99)).toEqual([
            king,
            moved,
        ])
    })

    it('returns input when fewer than two entries', () => {
        const single = [moved]

        expect(reorderConditionSubjectEntries(single, 0, 0)).toBe(single)
    })
})

describe('reorderConditionSubjectEntries with canonicalize', () => {
    it('preserves concrete figure order after canonicalize', () => {
        const reordered = reorderConditionSubjectEntries([
            { figureId: FIGURE_SUBJECT_MOVED },
            { figureId: 'king' },
            { figureId: 'rook' },
        ], 2, 1)

        expect(canonicalizeConditionSubjectEntries(reordered)).toEqual([
            { figureId: FIGURE_SUBJECT_MOVED },
            { figureId: 'rook' },
            { figureId: 'king' },
        ])
    })

    it('preserves interleaved role and figure order after canonicalize', () => {
        const reordered = reorderConditionSubjectEntries([
            { figureId: FIGURE_SUBJECT_MOVED },
            { figureId: 'king' },
            { figureId: 'rook' },
        ], 2, 0)

        expect(canonicalizeConditionSubjectEntries(reordered)).toEqual([
            { figureId: 'rook' },
            { figureId: FIGURE_SUBJECT_MOVED },
            { figureId: 'king' },
        ])
    })

    it('keeps rook before moved when input is already interleaved', () => {
        expect(canonicalizeConditionSubjectEntries([
            { figureId: 'rook' },
            { figureId: FIGURE_SUBJECT_MOVED },
        ])).toEqual([
            { figureId: 'rook' },
            { figureId: FIGURE_SUBJECT_MOVED },
        ])
    })
})

describe('resolveSubjectInstances entry order', () => {
    it('returns concrete instances in entries order after reorder', () => {
        const king = createFigurePlacement('king')
        const rook = createFigurePlacement('rook')
        const entries = canonicalizeConditionSubjectEntries(
            reorderConditionSubjectEntries([
                { figureId: 'king' },
                { figureId: 'rook' },
            ], 1, 0),
        )

        const instances = resolveSubjectInstances({
            entries,
            matchMode: 'any',
        }, {
            figuresByCoord: {
                '2,2': [king],
                '3,2': [rook],
            },
        })

        expect(instances).toHaveLength(2)
        expect(instances[0]?.placement.instanceId).toBe(rook.instanceId)
        expect(instances[1]?.placement.instanceId).toBe(king.instanceId)
    })

    it('returns interleaved role and figure instances in entries order', () => {
        const king = createFigurePlacement('king')
        const rook = createFigurePlacement('rook')
        const entries = canonicalizeConditionSubjectEntries([
            { figureId: 'rook' },
            { figureId: FIGURE_SUBJECT_MOVED },
        ])

        const instances = resolveSubjectInstances({
            entries,
            matchMode: 'any',
        }, {
            move: {
                from: { i: 0, j: 2 },
                to: { i: 2, j: 2 },
                actorPlacement: king,
                targetAtTo: rook,
                boardParameters: {} as never,
                catalog: [],
                eventRules: [],
                stepCause: 'manual',
            },
            figuresByCoord: {
                '2,2': [king],
                '3,2': [rook],
            },
        })

        expect(instances).toHaveLength(2)
        expect(instances[0]?.placement.instanceId).toBe(rook.instanceId)
        expect(instances[1]?.placement.instanceId).toBe(king.instanceId)
    })
})
