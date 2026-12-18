import { useCallback, useRef, useState } from 'react'
import { reorderConditionSubjectEntries } from '../../figureFilter'
import { FigureEventFigureFilter } from '../../types/events'

const DRAG_THRESHOLD_PX = 5

export interface UseTriggerEntryReorderOptions {
    entries: FigureEventFigureFilter[]
    enabled: boolean
    containerRef: React.RefObject<HTMLElement | null>
    onReorder: (next: FigureEventFigureFilter[]) => void
}

export interface TriggerEntryReorderTileState {
    isDragging: boolean
    isDropTarget: boolean
    onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => void
    onPointerMove: (event: React.PointerEvent<HTMLDivElement>) => void
    onPointerUp: (event: React.PointerEvent<HTMLDivElement>) => void
    onPointerCancel: (event: React.PointerEvent<HTMLDivElement>) => void
}

export function useTriggerEntryReorder({
    entries,
    enabled,
    containerRef,
    onReorder,
}: UseTriggerEntryReorderOptions) {
    const dragRef = useRef<{
        pointerId: number
        fromIndex: number
        startX: number
        startY: number
        dragging: boolean
    } | null>(null)

    const [dragFromIndex, setDragFromIndex] = useState<number | null>(null)
    const [dropIndex, setDropIndex] = useState<number | null>(null)
    const [isActiveDrag, setIsActiveDrag] = useState(false)

    const resolveIndexFromPoint = useCallback((clientX: number, clientY: number): number | null => {
        const container = containerRef.current

        if (!container) {
            return null
        }

        const target = document.elementFromPoint(clientX, clientY)
        const tile = target?.closest<HTMLElement>('[data-entry-index]')

        if (!tile || !container.contains(tile)) {
            return null
        }

        const index = Number(tile.dataset.entryIndex)

        return Number.isFinite(index) ? index : null
    }, [containerRef])

    const resetDrag = useCallback(() => {
        dragRef.current = null
        setDragFromIndex(null)
        setDropIndex(null)
        setIsActiveDrag(false)
    }, [])

    const getTileProps = useCallback((index: number): TriggerEntryReorderTileState | undefined => {
        if (!enabled) {
            return undefined
        }

        const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
            if (event.button !== 0) {
                return
            }

            dragRef.current = {
                pointerId: event.pointerId,
                fromIndex: index,
                startX: event.clientX,
                startY: event.clientY,
                dragging: false,
            }
            setDragFromIndex(index)
            setDropIndex(index)
            event.currentTarget.setPointerCapture(event.pointerId)
        }

        const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
            const drag = dragRef.current

            if (!drag || drag.pointerId !== event.pointerId) {
                return
            }

            const dx = event.clientX - drag.startX
            const dy = event.clientY - drag.startY

            if (!drag.dragging) {
                if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) {
                    return
                }

                drag.dragging = true
                setIsActiveDrag(true)
            }

            event.preventDefault()
            const hovered = resolveIndexFromPoint(event.clientX, event.clientY)
            setDropIndex(hovered ?? drag.fromIndex)
        }

        const finishDrag = (event: React.PointerEvent<HTMLDivElement>) => {
            const drag = dragRef.current

            if (!drag || drag.pointerId !== event.pointerId) {
                return
            }

            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                event.currentTarget.releasePointerCapture(event.pointerId)
            }

            if (drag.dragging) {
                const targetIndex = resolveIndexFromPoint(event.clientX, event.clientY) ?? drag.fromIndex

                if (targetIndex !== drag.fromIndex) {
                    onReorder(reorderConditionSubjectEntries(entries, drag.fromIndex, targetIndex))
                }

                event.preventDefault()
                event.stopPropagation()
            }

            resetDrag()
        }

        return {
            isDragging: isActiveDrag && dragFromIndex === index,
            isDropTarget: isActiveDrag
                && dropIndex === index
                && dragFromIndex != null
                && dragFromIndex !== index,
            onPointerDown,
            onPointerMove,
            onPointerUp: finishDrag,
            onPointerCancel: finishDrag,
        }
    }, [
        dragFromIndex,
        dropIndex,
        enabled,
        entries,
        isActiveDrag,
        onReorder,
        resetDrag,
        resolveIndexFromPoint,
    ])

    return {
        getTileProps,
        isDragging: isActiveDrag,
    }
}
