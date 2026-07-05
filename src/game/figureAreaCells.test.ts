import { describe, expect, it } from 'vitest'
import { cellsFromRect, toggleRectCells } from './figureAreaCells'

describe('cellsFromRect', () => {
    it('expands a rectangle into individual cells, normalized/sorted', () => {
        expect(cellsFromRect({ x1: 1, y1: 1, x2: 2, y2: 2 })).toEqual([
            { x: 1, y: 1 }, { x: 2, y: 1 },
            { x: 1, y: 2 }, { x: 2, y: 2 },
        ])
    })

    it('handles corners given in any order (min/max resolved)', () => {
        expect(cellsFromRect({ x1: 3, y1: 3, x2: 1, y2: 1 })).toEqual(cellsFromRect({ x1: 1, y1: 1, x2: 3, y2: 3 }))
    })

    it('degenerates to a single cell when x1==x2 and y1==y2', () => {
        expect(cellsFromRect({ x1: 5, y1: 5, x2: 5, y2: 5 })).toEqual([{ x: 5, y: 5 }])
    })
})

describe('toggleRectCells', () => {
    it('adds cells that are absent within the rect', () => {
        const result = toggleRectCells([], { x1: 1, y1: 1, x2: 2, y2: 1 })
        expect(result).toEqual([{ x: 1, y: 1 }, { x: 2, y: 1 }])
    })

    it('removes cells that are already present within the rect', () => {
        const result = toggleRectCells([{ x: 1, y: 1 }, { x: 2, y: 1 }], { x1: 1, y1: 1, x2: 2, y2: 1 })
        expect(result).toEqual([])
    })

    it('inverts each cell independently — mixed add/remove within one rect', () => {
        const result = toggleRectCells([{ x: 1, y: 1 }], { x1: 1, y1: 1, x2: 2, y2: 1 })
        expect(result).toEqual([{ x: 2, y: 1 }])
    })

    it('leaves cells outside the rect untouched', () => {
        const result = toggleRectCells([{ x: 5, y: 5 }], { x1: 1, y1: 1, x2: 2, y2: 1 })
        expect(result).toEqual([{ x: 2, y: 1 }, { x: 1, y: 1 }, { x: 5, y: 5 }].sort((a, b) => a.y - b.y || a.x - b.x))
    })
})
