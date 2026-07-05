import React, { FC, useEffect, useState } from 'react'
import { useGameContext } from '../../context'
import { coordKey, iterGridCoords } from '../../types/coords'
import { FigureEventAreaCell } from '../../types/events'
import { cellsFromRect, hasFigureAreaCell } from '../../figureAreaCells'
import { useBoardAreaCellPicker } from './useBoardAreaCellPicker'
import styles from './BoardAreaCellsGrid.module.css'

export interface BoardAreaCellsGridProps {
    cells: FigureEventAreaCell[]
    onChange: (cells: FigureEventAreaCell[]) => void
}

const MAX_PREVIEW_PX = 200

/** Same click/drag-to-invert cell picker as the on-board overlay used to be; hovering also previews the selection on the real board. */
export const BoardAreaCellsGrid: FC<BoardAreaCellsGridProps> = ({ cells, onChange }) => {
    const { state: { boardParameters }, setPreviewBoardAreaCells } = useGameContext()
    const { n, m, cellXDistance, cellYDistance } = boardParameters

    const { handlePointerDown, handlePointerEnter, handlePointerUp, isInsideDrag, previewCells, reset } = useBoardAreaCellPicker(cells, onChange)

    const [isHovered, setIsHovered] = useState(false)

    // previewCells already reflects an in-progress drag, so the board updates live, not just on pointer-up.
    useEffect(() => {
        if (isHovered) {
            setPreviewBoardAreaCells(previewCells)
        }
    }, [isHovered, previewCells, setPreviewBoardAreaCells])

    useEffect(() => () => {
        setPreviewBoardAreaCells(undefined)
    }, [setPreviewBoardAreaCells])

    const handleMouseEnter = () => setIsHovered(true)
    const handleMouseLeave = () => {
        setIsHovered(false)
        setPreviewBoardAreaCells(undefined)
    }

    // Right-click clears the selection; right-click again on an already-empty selection fills the whole board.
    const handleContextMenu = (event: React.MouseEvent) => {
        event.preventDefault()
        reset()
        onChange(cells.length > 0 ? [] : cellsFromRect({ x1: 1, y1: 1, x2: n, y2: m }))
    }

    const boardWidth = cellXDistance * n
    const boardHeight = cellYDistance * m

    if (boardWidth <= 0 || boardHeight <= 0) {
        return null
    }

    const scale = Math.min(1, MAX_PREVIEW_PX / Math.max(boardWidth, boardHeight))
    const previewWidth = boardWidth * scale
    const previewHeight = boardHeight * scale

    return (
        <svg
            className={styles.board}
            viewBox={`0 0 ${boardWidth} ${boardHeight}`}
            width={previewWidth}
            height={previewHeight}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            onContextMenu={handleContextMenu}
        >
            <rect x={0} y={0} width={boardWidth} height={boardHeight} className={styles.boardOutline} />
            {iterGridCoords(n, m).map((coord) => {
                const x = coord.i + 1
                const y = coord.j + 1
                const insideDrag = isInsideDrag(coord)
                const willBeSelected = hasFigureAreaCell(previewCells, x, y)

                return (
                    <rect
                        key={coordKey(coord)}
                        x={coord.i * cellXDistance}
                        y={coord.j * cellYDistance}
                        width={cellXDistance}
                        height={cellYDistance}
                        fill={willBeSelected ? 'rgba(30,120,255,0.35)' : 'transparent'}
                        stroke={insideDrag ? 'rgba(255,140,0,0.9)' : (willBeSelected ? 'rgba(30,120,255,0.9)' : 'rgba(0,0,0,0.15)')}
                        strokeWidth={insideDrag ? 2 : 1}
                        style={{ pointerEvents: 'all', cursor: 'pointer' }}
                        onPointerDown={(event) => {
                            if (event.button === 0) {
                                handlePointerDown(coord)
                            }
                        }}
                        onPointerEnter={() => handlePointerEnter(coord)}
                        onPointerUp={handlePointerUp}
                    />
                )
            })}
        </svg>
    )
}
