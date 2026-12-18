import { useCallback, useEffect, useRef, useState, type FocusEvent, type MouseEvent, type RefObject } from 'react'

export const HOVER_PANEL_CLOSE_DELAY_MS = 120

export function isRelatedTargetInside(
    related: EventTarget | null,
    ...containers: Array<HTMLElement | null | undefined>
): boolean {
    if (!related || !(related instanceof Node)) {
        return false
    }

    return containers.some(container => container?.contains(related))
}

export interface UseHoverPanelOptions {
    disabled?: boolean
    extraRefs?: Array<RefObject<HTMLElement | null> | { current: HTMLElement | null }>
    onClose?: () => void
}

export function useHoverPanel(options: UseHoverPanelOptions = {}) {
    const { disabled = false, extraRefs = [], onClose } = options

    const [rootHovered, setRootHovered] = useState(false)
    const [panelHovered, setPanelHovered] = useState(false)
    const rootRef = useRef<HTMLDivElement>(null)
    const panelRef = useRef<HTMLDivElement>(null)
    const closeTimerRef = useRef<number | null>(null)

    const isOpen = !disabled && (rootHovered || panelHovered)

    const cancelScheduledClose = useCallback(() => {
        if (closeTimerRef.current != null) {
            window.clearTimeout(closeTimerRef.current)
            closeTimerRef.current = null
        }
    }, [])

    const close = useCallback(() => {
        cancelScheduledClose()
        setRootHovered(false)
        setPanelHovered(false)
        onClose?.()
    }, [cancelScheduledClose, onClose])

    const scheduleClose = useCallback(() => {
        cancelScheduledClose()
        closeTimerRef.current = window.setTimeout(close, HOVER_PANEL_CLOSE_DELAY_MS)
    }, [cancelScheduledClose, close])

    useEffect(() => () => {
        cancelScheduledClose()
    }, [cancelScheduledClose])

    const getHoverContainers = useCallback(() => [
        rootRef.current,
        panelRef.current,
        ...extraRefs.map(ref => ref.current),
    ], [extraRefs])

    const handleRootMouseEnter = useCallback(() => {
        if (disabled) {
            return
        }

        cancelScheduledClose()
        setRootHovered(true)
    }, [cancelScheduledClose, disabled])

    const handleRootMouseLeave = useCallback((event: MouseEvent<HTMLDivElement>) => {
        if (isRelatedTargetInside(event.relatedTarget, ...getHoverContainers())) {
            return
        }

        scheduleClose()
    }, [getHoverContainers, scheduleClose])

    const handlePanelMouseEnter = useCallback(() => {
        cancelScheduledClose()
        setPanelHovered(true)
    }, [cancelScheduledClose])

    const handlePanelMouseLeave = useCallback((event: MouseEvent<HTMLDivElement>) => {
        if (isRelatedTargetInside(event.relatedTarget, ...getHoverContainers())) {
            return
        }

        scheduleClose()
    }, [getHoverContainers, scheduleClose])

    const handlePanelBlur = useCallback((event: FocusEvent<HTMLDivElement>) => {
        if (isRelatedTargetInside(event.relatedTarget, ...getHoverContainers())) {
            return
        }

        scheduleClose()
    }, [getHoverContainers, scheduleClose])

    return {
        rootRef,
        panelRef,
        isOpen,
        close,
        onRootMouseEnter: handleRootMouseEnter,
        onRootMouseLeave: handleRootMouseLeave,
        onPanelMouseEnter: handlePanelMouseEnter,
        onPanelMouseLeave: handlePanelMouseLeave,
        onPanelBlur: handlePanelBlur,
    }
}
