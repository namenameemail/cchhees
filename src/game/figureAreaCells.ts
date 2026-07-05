import { FigureEventAreaCell } from './types/events'

export function areaCellKey(x: number, y: number): string {
    return `${Math.trunc(x)},${Math.trunc(y)}`
}

export function normalizeFigureAreaCells(cells?: FigureEventAreaCell[]): FigureEventAreaCell[] {
    if (!cells?.length) {
        return []
    }

    const seen = new Set<string>()
    const normalized: FigureEventAreaCell[] = []

    for (const cell of cells) {
        const x = Math.trunc(cell.x)
        const y = Math.trunc(cell.y)

        if (!Number.isFinite(x) || !Number.isFinite(y)) {
            continue
        }

        const key = areaCellKey(x, y)

        if (seen.has(key)) {
            continue
        }

        seen.add(key)
        normalized.push({ x, y })
    }

    return normalized.sort((left, right) => {
        if (left.y !== right.y) {
            return left.y - right.y
        }

        return left.x - right.x
    })
}

export function migrateLegacyFigureAreaCells(
    halfWidth?: number,
    halfHeight?: number,
): FigureEventAreaCell[] {
    const width = Math.max(0, Math.trunc(halfWidth ?? 0))
    const height = Math.max(0, Math.trunc(halfHeight ?? 0))
    const cells: FigureEventAreaCell[] = []

    for (let x = -width; x <= width; x += 1) {
        for (let y = -height; y <= height; y += 1) {
            cells.push({ x, y })
        }
    }

    return normalizeFigureAreaCells(cells)
}

export function hasFigureAreaCell(cells: FigureEventAreaCell[], x: number, y: number): boolean {
    const key = areaCellKey(x, y)

    return cells.some(cell => areaCellKey(cell.x, cell.y) === key)
}

export interface FigureAreaRect {
    x1: number
    y1: number
    x2: number
    y2: number
}

export function cellsFromRect(rect: FigureAreaRect): FigureEventAreaCell[] {
    const xMin = Math.trunc(Math.min(rect.x1, rect.x2))
    const xMax = Math.trunc(Math.max(rect.x1, rect.x2))
    const yMin = Math.trunc(Math.min(rect.y1, rect.y2))
    const yMax = Math.trunc(Math.max(rect.y1, rect.y2))
    const cells: FigureEventAreaCell[] = []

    for (let y = yMin; y <= yMax; y += 1) {
        for (let x = xMin; x <= xMax; x += 1) {
            cells.push({ x, y })
        }
    }

    return normalizeFigureAreaCells(cells)
}

/** Inverts (adds if absent, removes if present) every cell within rect — used by the on-board drag-select picker. */
export function toggleRectCells(cells: FigureEventAreaCell[], rect: FigureAreaRect): FigureEventAreaCell[] {
    const toggled = cellsFromRect(rect)
    const toggledKeys = new Set(toggled.map(cell => areaCellKey(cell.x, cell.y)))
    const kept = cells.filter(cell => !toggledKeys.has(areaCellKey(cell.x, cell.y)))
    const added = toggled.filter(cell => !hasFigureAreaCell(cells, cell.x, cell.y))

    return normalizeFigureAreaCells([...kept, ...added])
}

export function getFarthestFigureAreaOffset(cells: FigureEventAreaCell[]): number {
    let farthest = 0

    for (const cell of cells) {
        farthest = Math.max(farthest, Math.abs(Math.trunc(cell.x)), Math.abs(Math.trunc(cell.y)))
    }

    return farthest
}
