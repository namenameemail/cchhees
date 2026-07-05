import { useCallback, useEffect, useMemo, useState } from 'react'
import { CellCoord } from '../../types/coords'
import { FigureEventAreaCell } from '../../types/events'
import { toggleRectCells } from '../../figureAreaCells'

function rectFromDrag(anchor: CellCoord, current: CellCoord) {
    return {
        x1: Math.min(anchor.i, current.i) + 1,
        x2: Math.max(anchor.i, current.i) + 1,
        y1: Math.min(anchor.j, current.j) + 1,
        y2: Math.max(anchor.j, current.j) + 1,
    }
}

/**
 * Shared click/drag-to-invert cell picker gesture — used identically by the on-board
 * overlay (Board.tsx) and the in-form mini-grid (BoardAreaCellsGrid.tsx), so both surfaces
 * behave the same way: a click is just a drag whose anchor and endpoint are the same cell.
 */
export function useBoardAreaCellPicker(
    cells: FigureEventAreaCell[],
    onCellsChange: (cells: FigureEventAreaCell[]) => void,
) {
    const [dragAnchor, setDragAnchor] = useState<CellCoord | undefined>(undefined)
    const [dragCurrent, setDragCurrent] = useState<CellCoord | undefined>(undefined)

    const handlePointerDown = useCallback((coord: CellCoord) => {
        setDragAnchor(coord)
        setDragCurrent(coord)
    }, [])

    const handlePointerEnter = useCallback((coord: CellCoord) => {
        setDragCurrent(prev => (dragAnchor ? coord : prev))
    }, [dragAnchor])

    const handlePointerUp = useCallback(() => {
        if (!dragAnchor || !dragCurrent) {
            return
        }

        onCellsChange(toggleRectCells(cells, rectFromDrag(dragAnchor, dragCurrent)))
        setDragAnchor(undefined)
        setDragCurrent(undefined)
    }, [cells, onCellsChange, dragAnchor, dragCurrent])

    // What `cells` would become if the drag were committed right now — lets consumers
    // (e.g. the on-board preview) show the pending result live, before pointer-up.
    const previewCells = useMemo(() => {
        if (!dragAnchor || !dragCurrent) {
            return cells
        }

        return toggleRectCells(cells, rectFromDrag(dragAnchor, dragCurrent))
    }, [cells, dragAnchor, dragCurrent])

    // Fallback in case the pointer is released outside any cell.
    useEffect(() => {
        if (!dragAnchor) {
            return
        }

        window.addEventListener('pointerup', handlePointerUp)
        return () => window.removeEventListener('pointerup', handlePointerUp)
    }, [dragAnchor, handlePointerUp])

    const isInsideDrag = useCallback((coord: CellCoord) => {
        if (!dragAnchor || !dragCurrent) {
            return false
        }

        return coord.i >= Math.min(dragAnchor.i, dragCurrent.i)
            && coord.i <= Math.max(dragAnchor.i, dragCurrent.i)
            && coord.j >= Math.min(dragAnchor.j, dragCurrent.j)
            && coord.j <= Math.max(dragAnchor.j, dragCurrent.j)
    }, [dragAnchor, dragCurrent])

    const reset = useCallback(() => {
        setDragAnchor(undefined)
        setDragCurrent(undefined)
    }, [])

    return { handlePointerDown, handlePointerEnter, handlePointerUp, isInsideDrag, reset, previewCells }
}
