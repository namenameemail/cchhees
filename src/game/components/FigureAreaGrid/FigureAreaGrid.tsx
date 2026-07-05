import React, { FC, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import {
    DragEvent,
    DragHandler,
    getNumberDragDelta,
    NumberDragDirection,
    scaleNumberDragDelta,
} from 'bbuutoonnss'
import { FigureId, FigureMoveDirection } from '../../types/figures'
import { FigureEventAreaCell } from '../../types/events'
import { resolveMoveDirectionAngleDegrees } from '../../moveRules'
import { FigureSVG } from '../FigureSVG'
import {
    AREA_GRID_AREA_SIZE,
    AreaGridBounds,
    clampAreaGridBounds,
    getCellVisualPosition,
    getAreaOffsetVisualCenter,
    getMinAreaGridBounds,
    getVisualGridDimensions,
    hasAreaCell,
    isCenterOffset,
    iterGridCellsAsymmetric,
    normalizeAreaCells,
    resolveAreaOffsetFromAnchorDrag,
    screenDeltaToLogicalCellOffset,
    setAreaCell,
    toggleAreaCell,
    transformGridBorderForDirection,
} from './figureAreaGrid'
import styles from './FigureAreaGrid.module.css'

export interface FigureAreaGridProps {
    cells: FigureEventAreaCell[]
    previewFigureId?: FigureId
    previewStateIndex?: number
    moveDirection?: FigureMoveDirection
    onChange: (cells: FigureEventAreaCell[]) => void
    singleCell?: boolean
    orientToTeamDirection?: boolean
    onOrientToggle?: () => void
}

const AREA_GRID_DRAG_PIXELS_PER_STEP = 8
const ANCHOR_DRAG_MOVE_THRESHOLD_PX = 4

type GridBorder = 'top' | 'bottom' | 'left' | 'right'
type GridCorner = 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight'

const GRID_BORDER_DRAG_DIRECTION: Record<GridBorder, NumberDragDirection> = {
    top: NumberDragDirection.ny,
    bottom: NumberDragDirection.y,
    left: NumberDragDirection.nx,
    right: NumberDragDirection.x,
}

const GRID_BORDER_HANDLES: Array<{ border: GridBorder; className: keyof typeof styles }> = [
    { border: 'top', className: 'gridResizeHandleTop' },
    { border: 'bottom', className: 'gridResizeHandleBottom' },
    { border: 'left', className: 'gridResizeHandleLeft' },
    { border: 'right', className: 'gridResizeHandleRight' },
]

const GRID_CORNER_BORDERS: Record<GridCorner, [GridBorder, GridBorder]> = {
    topLeft: ['top', 'left'],
    topRight: ['top', 'right'],
    bottomLeft: ['bottom', 'left'],
    bottomRight: ['bottom', 'right'],
}

const GRID_CORNER_HANDLES: Array<{ corner: GridCorner; className: keyof typeof styles }> = [
    { corner: 'topLeft', className: 'gridResizeHandleTopLeft' },
    { corner: 'topRight', className: 'gridResizeHandleTopRight' },
    { corner: 'bottomLeft', className: 'gridResizeHandleBottomLeft' },
    { corner: 'bottomRight', className: 'gridResizeHandleBottomRight' },
]

export const FigureAreaGrid: FC<FigureAreaGridProps> = ({
    cells,
    previewFigureId,
    previewStateIndex = 0,
    moveDirection,
    onChange,
    singleCell,
    orientToTeamDirection,
    onOrientToggle,
}) => {
    const normalizedCells = useMemo(() => normalizeAreaCells(cells), [cells])
    const minBounds = useMemo(() => getMinAreaGridBounds(normalizedCells), [normalizedCells])
    const [bounds, setBounds] = useState<AreaGridBounds>(minBounds)
    const boundsRef = useRef(bounds)
    boundsRef.current = bounds
    const [gridAreaSize, setGridAreaSize] = useState(AREA_GRID_AREA_SIZE)
    const gridAreaRef = useRef<HTMLDivElement>(null)
    const normalizedCellsRef = useRef(normalizedCells)
    normalizedCellsRef.current = normalizedCells
    const internalChangeRef = useRef(false)
    const suppressClickRef = useRef(false)
    const lastDragCellRef = useRef<{ x: number; y: number } | null>(null)
    const anchorDragRef = useRef<{
        active: boolean
        moved: boolean
        pointerId: number
        startX: number
        startY: number
        startCell: { x: number; y: number }
        stepPx: number
        fromCenter: boolean
        selectedOnDown: boolean
    } | null>(null)
    const [anchorDragging, setAnchorDragging] = useState(false)
    const [anchorDragPreview, setAnchorDragPreview] = useState<{ logicalX: number; logicalY: number } | null>(null)

    const emitChange = useCallback((nextCells: FigureEventAreaCell[]) => {
        internalChangeRef.current = true
        onChange(normalizeAreaCells(nextCells))
    }, [onChange])

    const applyMinBounds = useCallback((cells: FigureEventAreaCell[]) => {
        const next = getMinAreaGridBounds(cells)
        boundsRef.current = next
        setBounds(next)
    }, [])

    // When cells change from outside (switching moves): reset to minimum.
    // When cells change from our own edit: skip reset, let the clamp effect handle expansion.
    useEffect(() => {
        if (internalChangeRef.current) {
            internalChangeRef.current = false
        } else {
            setBounds(getMinAreaGridBounds(normalizedCells))
        }
    }, [normalizedCells])

    // Safety net: reset when figure/state context changes independently of cells
    useEffect(() => {
        setBounds(getMinAreaGridBounds(normalizedCellsRef.current))
    }, [previewFigureId, previewStateIndex])

    useEffect(() => {
        if (singleCell) {
            applyMinBounds(normalizedCells)
            return
        }

        setBounds(current => clampAreaGridBounds(current, normalizedCells))
    }, [normalizedCells, singleCell, applyMinBounds])

    useEffect(() => {
        if (!anchorDragging) {
            return
        }

        const previousCursor = document.body.style.cursor
        document.body.style.cursor = 'none'

        return () => {
            document.body.style.cursor = previousCursor
        }
    }, [anchorDragging])

    useEffect(() => {
        const gridArea = gridAreaRef.current

        if (!gridArea) {
            return
        }

        const updateSize = () => {
            setGridAreaSize(gridArea.clientWidth || AREA_GRID_AREA_SIZE)
        }

        updateSize()

        const observer = new ResizeObserver(updateSize)
        observer.observe(gridArea)

        return () => observer.disconnect()
    }, [])

    const handleBoundChange = useCallback((field: keyof AreaGridBounds, value: number) => {
        setBounds(current => {
            const next = { ...current, [field]: value }
            return clampAreaGridBounds(next, normalizedCells)
        })
    }, [normalizedCells])

    const handleGridBorderDrag = useCallback((
        border: GridBorder,
        event: DragEvent,
        _pointerEvent: PointerEvent,
        savedValue: number,
    ) => {
        const logicalBorder = moveDirection ? transformGridBorderForDirection(border, moveDirection) : border
        // drag direction follows the physical handle in screen space, not the logical bound
        const dragDirection = GRID_BORDER_DRAG_DIRECTION[border]
        const delta = scaleNumberDragDelta(
            getNumberDragDelta[dragDirection](event.x, event.y),
            AREA_GRID_DRAG_PIXELS_PER_STEP,
        )

        handleBoundChange(logicalBorder, savedValue + delta)
    }, [handleBoundChange, moveDirection])

    const handleGridCornerDrag = useCallback((
        corner: GridCorner,
        event: DragEvent,
        savedValue: [number, number],
    ) => {
        const [physBorder1, physBorder2] = GRID_CORNER_BORDERS[corner]
        const lb1 = moveDirection ? transformGridBorderForDirection(physBorder1, moveDirection) : physBorder1
        const lb2 = moveDirection ? transformGridBorderForDirection(physBorder2, moveDirection) : physBorder2
        const delta1 = scaleNumberDragDelta(
            getNumberDragDelta[GRID_BORDER_DRAG_DIRECTION[physBorder1]](event.x, event.y),
            AREA_GRID_DRAG_PIXELS_PER_STEP,
        )
        const delta2 = scaleNumberDragDelta(
            getNumberDragDelta[GRID_BORDER_DRAG_DIRECTION[physBorder2]](event.x, event.y),
            AREA_GRID_DRAG_PIXELS_PER_STEP,
        )
        setBounds(current => clampAreaGridBounds(
            { ...current, [lb1]: savedValue[0] + delta1, [lb2]: savedValue[1] + delta2 },
            normalizedCells,
        ))
    }, [moveDirection, normalizedCells])

    const handleCellClick = useCallback((event: React.MouseEvent, x: number, y: number) => {
        event.preventDefault()
        event.stopPropagation()

        if (suppressClickRef.current) {
            suppressClickRef.current = false
            return
        }

        if (isCenterOffset(x, y)) {
            return
        }

        emitChange(singleCell ? setAreaCell(normalizedCells, x, y) : toggleAreaCell(normalizedCells, x, y))
    }, [emitChange, normalizedCells, singleCell])

    const finishAnchorDrag = useCallback((event?: PointerEvent) => {
        const drag = anchorDragRef.current

        if (!drag?.active) {
            return
        }

        const movedByPointer = event !== undefined && (
            Math.abs(event.clientX - drag.startX) > ANCHOR_DRAG_MOVE_THRESHOLD_PX
            || Math.abs(event.clientY - drag.startY) > ANCHOR_DRAG_MOVE_THRESHOLD_PX
        )
        const moved = drag.moved || movedByPointer

        if (moved) {
            suppressClickRef.current = true
        } else if (drag.fromCenter && onOrientToggle) {
            onOrientToggle()
        } else if (drag.selectedOnDown) {
            suppressClickRef.current = true
        }

        anchorDragRef.current = null
        lastDragCellRef.current = null
        setAnchorDragPreview(null)
        setAnchorDragging(false)
    }, [onOrientToggle])

    const applyAnchorDragPointer = useCallback((x: number, y: number) => {
        const tx = Math.trunc(x)
        const ty = Math.trunc(y)
        const nextCell = [{ x: tx, y: ty }]

        applyMinBounds(nextCell)

        if (lastDragCellRef.current?.x === tx && lastDragCellRef.current?.y === ty) {
            return
        }

        lastDragCellRef.current = { x: tx, y: ty }
        emitChange(nextCell)
    }, [applyMinBounds, emitChange])

    const beginSingleCellDrag = useCallback((
        event: React.PointerEvent<HTMLDivElement>,
        fromCenter: boolean,
        grabX: number,
        grabY: number,
    ) => {
        const gridEl = gridAreaRef.current
        const gridWidth = gridEl?.clientWidth || gridAreaSize
        const visualDims = getVisualGridDimensions(boundsRef.current, moveDirection)
        const cellSize = gridWidth > 0
            ? Math.max(1, Math.floor((gridWidth - (visualDims.cols - 1)) / visualDims.cols))
            : 1

        event.preventDefault()
        event.stopPropagation()
        gridEl?.setPointerCapture(event.pointerId)
        lastDragCellRef.current = null
        anchorDragRef.current = {
            active: true,
            moved: false,
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            startCell: fromCenter ? { x: 0, y: 0 } : { x: grabX, y: grabY },
            stepPx: cellSize + 1,
            fromCenter,
            selectedOnDown: false,
        }
        setAnchorDragging(true)
    }, [gridAreaSize, moveDirection])

    const handleCenterPointerDown = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
        if (!singleCell) {
            return
        }

        beginSingleCellDrag(event, true, 0, 0)
    }, [singleCell, beginSingleCellDrag])

    const handleCellPointerDown = useCallback((
        event: React.PointerEvent<HTMLDivElement>,
        x: number,
        y: number,
        isActive: boolean,
    ) => {
        if (!singleCell) {
            return
        }

        beginSingleCellDrag(event, false, x, y)

        if (!isActive) {
            applyAnchorDragPointer(x, y)

            if (anchorDragRef.current) {
                anchorDragRef.current.selectedOnDown = true
            }
        }
    }, [singleCell, beginSingleCellDrag, applyAnchorDragPointer])

    const handleGridPointerMove = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
        const drag = anchorDragRef.current

        if (!singleCell || !drag?.active || drag.pointerId !== event.pointerId) {
            return
        }

        const pixelDeltaX = event.clientX - drag.startX
        const pixelDeltaY = event.clientY - drag.startY
        const fractional = screenDeltaToLogicalCellOffset(
            pixelDeltaX,
            pixelDeltaY,
            drag.stepPx,
            moveDirection,
        )
        const logicalX = drag.startCell.x + fractional.dx
        const logicalY = drag.startCell.y + fractional.dy

        if (pixelDeltaX !== 0 || pixelDeltaY !== 0) {
            setAnchorDragPreview({ logicalX, logicalY })
        } else {
            setAnchorDragPreview(null)
        }

        const offset = resolveAreaOffsetFromAnchorDrag(
            drag.startCell,
            { x: drag.startX, y: drag.startY },
            { x: event.clientX, y: event.clientY },
            drag.stepPx,
            moveDirection,
        )

        if (!offset) {
            return
        }

        drag.moved = true
        applyAnchorDragPointer(offset.x, offset.y)
    }, [singleCell, moveDirection, applyAnchorDragPointer])

    const handleGridPointerUp = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
        if (anchorDragRef.current?.pointerId !== event.pointerId) {
            return
        }

        if (gridAreaRef.current?.hasPointerCapture(event.pointerId)) {
            gridAreaRef.current.releasePointerCapture(event.pointerId)
        }

        finishAnchorDrag(event.nativeEvent)
    }, [finishAnchorDrag])

    useEffect(() => {
        if (!anchorDragging) {
            return
        }

        const handleWindowPointerUp = (event: PointerEvent) => {
            if (anchorDragRef.current?.pointerId === event.pointerId) {
                finishAnchorDrag(event)
            }
        }

        window.addEventListener('pointerup', handleWindowPointerUp)
        return () => window.removeEventListener('pointerup', handleWindowPointerUp)
    }, [anchorDragging, finishAnchorDrag])

    const gridCells = useMemo(() => iterGridCellsAsymmetric(bounds), [bounds])
    const visualDims = useMemo(
        () => getVisualGridDimensions(bounds, moveDirection),
        [bounds, moveDirection],
    )
    const cellSize = gridAreaSize > 0
        ? Math.max(1, Math.floor((gridAreaSize - (visualDims.cols - 1)) / visualDims.cols))
        : 1
    const previewSize = Math.max(1, cellSize)
    const figureTransform = useMemo(() => {
        switch (moveDirection) {
            case 'right': return 'rotate(90deg)'
            case 'left': return 'rotate(-90deg)'
            case 'down': return 'rotate(180deg)'
            default: return undefined
        }
    }, [moveDirection])

    const teamArrowAngle = useMemo(
        () => resolveMoveDirectionAngleDegrees(moveDirection),
        [moveDirection],
    )

    const arrowMarkerId = useId().replace(/:/g, 'a')

    const arrowSvg = useMemo(() => {
        if (!singleCell || normalizedCells.length !== 1 || gridAreaSize === 0) return null
        const cell = normalizedCells[0]
        const anchorVisual = getCellVisualPosition(0, 0, bounds, moveDirection)
        const cellVisual = getCellVisualPosition(cell.x, cell.y, bounds, moveDirection)
        const step = cellSize + 1
        const ax = (anchorVisual.col - 1) * step + cellSize / 2
        const ay = (anchorVisual.row - 1) * step + cellSize / 2
        const bx = (cellVisual.col - 1) * step + cellSize / 2
        const by = (cellVisual.row - 1) * step + cellSize / 2
        const dx = bx - ax
        const dy = by - ay
        const dist = Math.sqrt(dx * dx + dy * dy)
        if (dist === 0) return null
        const inset = Math.min(cellSize * 0.35, dist * 0.3)
        const ux = dx / dist
        const uy = dy / dist
        const x1 = ax + ux * inset
        const y1 = ay + uy * inset
        const x2 = bx - ux * inset
        const y2 = by - uy * inset
        const svgH = Math.round(gridAreaSize * visualDims.rows / visualDims.cols)
        return (
            <svg
                style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none', zIndex: 1 }}
                width={gridAreaSize}
                height={svgH}
                viewBox={`0 0 ${gridAreaSize} ${svgH}`}
            >
                <defs>
                    <marker
                        id={arrowMarkerId}
                        markerUnits="userSpaceOnUse"
                        markerWidth={8}
                        markerHeight={8}
                        refX={7}
                        refY={4}
                        orient="auto"
                    >
                        <path d="M0,0 L0,8 L7,4 z" fill="rgba(30, 80, 200, 0.85)" />
                    </marker>
                </defs>
                <line
                    x1={x1} y1={y1} x2={x2} y2={y2}
                    stroke="rgba(30, 80, 200, 0.7)"
                    strokeWidth={1.5}
                    markerEnd={`url(#${arrowMarkerId})`}
                />
            </svg>
        )
    }, [singleCell, normalizedCells, gridAreaSize, bounds, moveDirection, cellSize, visualDims, arrowMarkerId])

    const dragPreviewSvg = useMemo(() => {
        if (!singleCell || !anchorDragging || !anchorDragPreview || gridAreaSize === 0) {
            return null
        }

        const step = cellSize + 1
        const start = getAreaOffsetVisualCenter(0, 0, bounds, moveDirection, cellSize, step)
        const end = getAreaOffsetVisualCenter(
            anchorDragPreview.logicalX,
            anchorDragPreview.logicalY,
            bounds,
            moveDirection,
            cellSize,
            step,
        )
        const dist = Math.hypot(end.x - start.x, end.y - start.y)

        if (dist < 1) {
            return null
        }

        const svgH = Math.round(gridAreaSize * visualDims.rows / visualDims.cols)

        return (
            <svg
                style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none', zIndex: 2 }}
                width={gridAreaSize}
                height={svgH}
                viewBox={`0 0 ${gridAreaSize} ${svgH}`}
            >
                <line
                    x1={start.x}
                    y1={start.y}
                    x2={end.x}
                    y2={end.y}
                    stroke="rgba(30, 80, 200, 0.35)"
                    strokeWidth={1.5}
                    strokeDasharray="4 3"
                />
                <circle
                    cx={end.x}
                    cy={end.y}
                    r={Math.max(2, cellSize * 0.12)}
                    fill="rgba(30, 80, 200, 0.5)"
                />
            </svg>
        )
    }, [singleCell, anchorDragging, anchorDragPreview, gridAreaSize, bounds, moveDirection, cellSize, visualDims])

    return (
        <div className={styles.areaGrid}>
            <div className={[
                styles.gridFrame,
                singleCell && anchorDragging ? styles.gridFrameAnchorDragging : '',
            ].filter(Boolean).join(' ')}>
                <div
                    ref={gridAreaRef}
                    className={[
                        styles.gridArea,
                        singleCell ? styles.gridAreaSingleCell : '',
                        singleCell && anchorDragging ? styles.gridAreaSingleCellAnchorDragging : '',
                    ].filter(Boolean).join(' ')}
                    style={{
                        '--grid-cols': visualDims.cols,
                        '--grid-rows': visualDims.rows,
                    } as React.CSSProperties}
                    onPointerMove={singleCell ? handleGridPointerMove : undefined}
                    onPointerUp={singleCell ? handleGridPointerUp : undefined}
                >
                    {gridCells.map(({ x, y }) => {
                        const { col, row } = getCellVisualPosition(x, y, bounds, moveDirection)
                        const cellStyle = { gridColumn: col, gridRow: row }
                        const isCenter = isCenterOffset(x, y)
                        const isActive = hasAreaCell(normalizedCells, x, y)

                        if (isCenter) {
                            const centerClassName = [
                                styles.cellCenter,
                                singleCell ? styles.cellCenterDraggable : '',
                                anchorDragging ? styles.cellCenterDragging : '',
                                !singleCell && onOrientToggle ? styles.cellCenterInteractive : '',
                            ].filter(Boolean).join(' ')

                            const orientTitle = singleCell
                                ? (onOrientToggle
                                    ? (orientToTeamDirection
                                        ? 'Перетащите для смещения; клик — переключить на координаты доски'
                                        : 'Перетащите для смещения; клик — переключить на направление команды')
                                    : 'Перетащите для выбора смещения')
                                : (onOrientToggle
                                    ? (orientToTeamDirection
                                        ? 'Направление команды (клик — переключить на координаты доски)'
                                        : 'Координаты доски (клик — переключить на направление команды)')
                                    : 'Якорная фигура')

                            return (
                                <div
                                    key={`${x},${y}`}
                                    className={centerClassName}
                                    style={cellStyle}
                                    title={orientTitle}
                                    onClick={!singleCell ? onOrientToggle : undefined}
                                    onPointerDown={singleCell ? handleCenterPointerDown : undefined}
                                >
                                    {previewFigureId ? (
                                        <div
                                            className={styles.figurePreviewWrapper}
                                            style={figureTransform ? { transform: figureTransform, transformOrigin: 'center' } : undefined}
                                        >
                                            <FigureSVG
                                                className={styles.figurePreview}
                                                figureId={previewFigureId}
                                                stateIndex={previewStateIndex}
                                                width={previewSize}
                                                height={previewSize}
                                            />
                                        </div>
                                    ) : singleCell ? (
                                        <div className={styles.anchorGradient} />
                                    ) : (
                                        <span className={styles.anchorPlaceholder} style={{ fontSize: Math.max(8, Math.round(previewSize * 0.65)) }}>?</span>
                                    )}
                                    {onOrientToggle && (
                                        <svg
                                            className={styles.orientIndicator}
                                            viewBox="0 0 20 20"
                                            xmlns="http://www.w3.org/2000/svg"
                                        >
                                            {orientToTeamDirection ? (
                                                <g transform={`rotate(${teamArrowAngle}, 10, 10)`}>
                                                    <line x1="4" y1="18.5" x2="4" y2="5.5" stroke="black" strokeWidth="1.5"/>
                                                    <polygon points="4,1.5 2,5.5 6,5.5" fill="black"/>
                                                </g>
                                            ) : (
                                                <>
                                                    <line x1="2" y1="2" x2="15.5" y2="2" stroke="#d33" strokeWidth="1.5"/>
                                                    <polygon points="18.5,2 14.5,0.5 14.5,3.5" fill="#d33"/>
                                                    <line x1="2" y1="2" x2="2" y2="15.5" stroke="#2a2" strokeWidth="1.5"/>
                                                    <polygon points="2,18.5 0.5,14.5 3.5,14.5" fill="#2a2"/>
                                                </>
                                            )}
                                        </svg>
                                    )}
                                </div>
                            )
                        }

                        const cellClassName = [
                            styles.cell,
                            isActive ? styles.cellActive : styles.cellEmpty,
                            singleCell ? styles.cellDraggable : '',
                            singleCell && anchorDragging ? styles.cellDragging : '',
                        ].filter(Boolean).join(' ')

                        const cellTitle = singleCell
                            ? (isActive
                                ? `Перетащите для смещения; клик — убрать (${x}, ${y})`
                                : `Перетащите для смещения; клик — выбрать (${x}, ${y})`)
                            : (isActive
                                ? `Убрать клетку (${x}, ${y})`
                                : `Добавить клетку (${x}, ${y})`)

                        return (
                            <div
                                key={`${x},${y}`}
                                className={cellClassName}
                                style={cellStyle}
                                title={cellTitle}
                                onClick={event => handleCellClick(event, x, y)}
                                onPointerDown={singleCell ? event => handleCellPointerDown(event, x, y, isActive) : undefined}
                            />
                        )
                    })}
                </div>
                {dragPreviewSvg}
                {arrowSvg}
                {!singleCell && GRID_BORDER_HANDLES.map(({ border, className }) => {
                    const transformedBorder = moveDirection ? transformGridBorderForDirection(border, moveDirection) : border
                    return (
                        <DragHandler<number>
                            key={border}
                            className={styles[className]}
                            pointerLock
                            saveValue={bounds[transformedBorder]}
                            onChange={(event, pointerEvent, savedValue) => {
                                const logicalBorder = moveDirection ? transformGridBorderForDirection(border, moveDirection) : border
                                handleGridBorderDrag(border, event, pointerEvent, savedValue ?? bounds[logicalBorder])
                            }}
                            title={`Изменить границу. Тяните ${border === 'top' ? 'вверх' : border === 'bottom' ? 'вниз' : border === 'left' ? 'влево' : 'вправо'} — увеличить.`}
                        />
                    )
                })}
                {!singleCell && GRID_CORNER_HANDLES.map(({ corner, className }) => {
                    const [pb1, pb2] = GRID_CORNER_BORDERS[corner]
                    const lb1 = moveDirection ? transformGridBorderForDirection(pb1, moveDirection) : pb1
                    const lb2 = moveDirection ? transformGridBorderForDirection(pb2, moveDirection) : pb2
                    return (
                        <DragHandler<[number, number]>
                            key={corner}
                            className={styles[className]}
                            pointerLock
                            saveValue={[bounds[lb1], bounds[lb2]]}
                            onChange={(event, _pointerEvent, savedValue) => {
                                handleGridCornerDrag(corner, event, savedValue ?? [bounds[lb1], bounds[lb2]])
                            }}
                        />
                    )
                })}
            </div>
        </div>
    )
}
