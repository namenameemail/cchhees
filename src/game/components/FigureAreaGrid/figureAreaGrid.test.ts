import { describe, expect, it } from 'vitest'
import {
    clampAreaGridBounds,
    expandBoundsToIncludeOffset,
    getAreaOffsetFromVisualPosition,
    getAreaOffsetVisualCenter,
    getCellVisualPosition,
    getMinAreaGridBounds,
    MAX_AREA_GRID_N,
    resolveAreaOffsetFromAnchorDrag,
    screenDeltaToLogicalCellDelta,
    screenDeltaToLogicalCellOffset,
} from './figureAreaGrid'

describe('expandBoundsToIncludeOffset', () => {
    const base = { top: 1, right: 1, bottom: 1, left: 1 }

    it('keeps bounds when offset already fits', () => {
        expect(expandBoundsToIncludeOffset(base, 1, 1)).toEqual(base)
    })

    it('expands left for negative x', () => {
        expect(expandBoundsToIncludeOffset(base, -2, 0)).toEqual({
            top: 1,
            right: 1,
            bottom: 1,
            left: 2,
        })
    })

    it('expands two sides for diagonal offset', () => {
        expect(expandBoundsToIncludeOffset(base, 2, 1)).toEqual({
            top: 1,
            right: 2,
            bottom: 1,
            left: 1,
        })
        expect(expandBoundsToIncludeOffset({ top: 0, right: 0, bottom: 0, left: 0 }, 2, 1)).toEqual({
            top: 0,
            right: 2,
            bottom: 1,
            left: 0,
        })
    })

    it('clamps through clampAreaGridBounds with cell constraint', () => {
        const expanded = expandBoundsToIncludeOffset(base, -2, 0)
        const cell = [{ x: -2, y: 0 }]

        expect(clampAreaGridBounds(expanded, cell)).toEqual({
            top: 1,
            right: 1,
            bottom: 1,
            left: 2,
        })
        expect(getMinAreaGridBounds(cell)).toEqual({
            top: 0,
            right: 0,
            bottom: 0,
            left: 2,
        })
    })
})

describe('getAreaOffsetFromVisualPosition', () => {
    const bounds = { top: 1, right: 2, bottom: 1, left: 1 }

    it.each([
        undefined,
        'up',
        'right',
        'down',
        'left',
    ] as const)('inverts getCellVisualPosition for direction %s', direction => {
        for (let y = -bounds.top; y <= bounds.bottom; y += 1) {
            for (let x = -bounds.left; x <= bounds.right; x += 1) {
                const visual = getCellVisualPosition(x, y, bounds, direction)
                const offset = getAreaOffsetFromVisualPosition(visual.col, visual.row, bounds, direction)
                expect(offset).toEqual({ x, y })
            }
        }
    })
})

describe('screenDeltaToLogicalCellDelta', () => {
    const stepPx = 61

    it('maps screen +X to logical +x for up', () => {
        expect(screenDeltaToLogicalCellDelta(stepPx, 0, stepPx, 'up')).toEqual({ dx: 1, dy: 0 })
    })

    it('maps screen +Y to logical +y for up', () => {
        expect(screenDeltaToLogicalCellDelta(0, stepPx, stepPx, 'up')).toEqual({ dx: 0, dy: 1 })
    })

    it('maps screen +Y to logical +x for right', () => {
        expect(screenDeltaToLogicalCellDelta(0, stepPx, stepPx, 'right')).toEqual({ dx: 1, dy: 0 })
    })

    it('maps screen +X to logical -y for right', () => {
        expect(screenDeltaToLogicalCellDelta(stepPx, 0, stepPx, 'right')).toEqual({ dx: 0, dy: -1 })
    })

    it('maps screen -X to logical +x for down', () => {
        expect(screenDeltaToLogicalCellDelta(-stepPx, 0, stepPx, 'down')).toEqual({ dx: 1, dy: 0 })
    })

    it('maps screen -Y to logical +y for left', () => {
        expect(screenDeltaToLogicalCellDelta(0, -stepPx, stepPx, 'left')).toEqual({ dx: 1, dy: 0 })
    })
})

describe('resolveAreaOffsetFromAnchorDrag', () => {
    const stepPx = 61
    const startMouse = { x: 100, y: 200 }

    it('adds delta to startCell', () => {
        expect(resolveAreaOffsetFromAnchorDrag(
            { x: 2, y: 0 },
            startMouse,
            { x: startMouse.x + stepPx, y: startMouse.y },
            stepPx,
        )).toEqual({ x: 3, y: 0 })
    })

    it('returns null for center offset', () => {
        expect(resolveAreaOffsetFromAnchorDrag(
            { x: 0, y: 0 },
            startMouse,
            startMouse,
            stepPx,
        )).toBeNull()
    })

    it('returns null when drag lands on center from non-center start', () => {
        expect(resolveAreaOffsetFromAnchorDrag(
            { x: 1, y: 0 },
            startMouse,
            { x: startMouse.x - stepPx, y: startMouse.y },
            stepPx,
        )).toBeNull()
    })

    it('clamps to MAX_AREA_GRID_N', () => {
        const far = startMouse.x + stepPx * (MAX_AREA_GRID_N + 5)
        expect(resolveAreaOffsetFromAnchorDrag(
            { x: 0, y: 0 },
            startMouse,
            { x: far, y: startMouse.y },
            stepPx,
        )).toEqual({ x: MAX_AREA_GRID_N, y: 0 })
    })
})

describe('screenDeltaToLogicalCellOffset', () => {
    const stepPx = 61

    it('returns fractional values without rounding', () => {
        expect(screenDeltaToLogicalCellOffset(stepPx / 2, 0, stepPx, 'up')).toEqual({ dx: 0.5, dy: 0 })
    })

    it('maps screen +X to fractional logical +x for up', () => {
        expect(screenDeltaToLogicalCellOffset(stepPx, 0, stepPx, 'up')).toEqual({ dx: 1, dy: 0 })
    })
})

describe('getAreaOffsetVisualCenter', () => {
    const bounds = { top: 0, right: 2, bottom: 2, left: 0 }
    const cellSize = 60
    const stepPx = 61

    it('places integer offset at cell center matching arrow math', () => {
        const visual = getCellVisualPosition(1, 0, bounds, 'up')
        const fromHelper = getAreaOffsetVisualCenter(1, 0, bounds, 'up', cellSize, stepPx)
        const fromArrow = {
            x: (visual.col - 1) * stepPx + cellSize / 2,
            y: (visual.row - 1) * stepPx + cellSize / 2,
        }

        expect(fromHelper).toEqual(fromArrow)
    })

    it('interpolates halfway between adjacent cells on x', () => {
        const origin = getAreaOffsetVisualCenter(0, 0, bounds, 'up', cellSize, stepPx)
        const one = getAreaOffsetVisualCenter(1, 0, bounds, 'up', cellSize, stepPx)
        const half = getAreaOffsetVisualCenter(0.5, 0, bounds, 'up', cellSize, stepPx)

        expect(half.x).toBeCloseTo((origin.x + one.x) / 2)
        expect(half.y).toBeCloseTo((origin.y + one.y) / 2)
    })
})
