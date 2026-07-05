import React, {
    useCallback,
    useLayoutEffect,
    useState,
    type CSSProperties,
    type FocusEvent,
    type MouseEvent,
    type ReactNode,
    type RefObject,
} from 'react'
import { createPortal } from 'react-dom'
import cn from 'classnames'
import selectStyles from './FigureStateSelect.module.css'
import {
    computeFiguresPanelFixedStyle,
    type PanelVerticalPlacement,
} from './panelPosition'

function useFixedPanelStyle(
    anchorRef: RefObject<HTMLElement | null>,
    panelRef: RefObject<HTMLElement | null>,
    isOpen: boolean,
    width: number,
    layoutDeps: unknown[],
): { style: CSSProperties; placement: PanelVerticalPlacement } {
    const [style, setStyle] = useState<CSSProperties>({})
    const [placement, setPlacement] = useState<PanelVerticalPlacement>('below')

    const update = useCallback(() => {
        const anchor = anchorRef.current
        const panel = panelRef.current

        if (!anchor || !panel) {
            return
        }

        const rect = anchor.getBoundingClientRect()
        const panelWidth = panel.offsetWidth || width
        const panelHeight = panel.offsetHeight
        const next = computeFiguresPanelFixedStyle(rect, panelWidth, panelHeight)

        setStyle(next.style)
        setPlacement(next.placement)
    }, [anchorRef, panelRef, width])

    useLayoutEffect(() => {
        if (!isOpen) {
            return
        }

        update()
        const frame = requestAnimationFrame(update)

        window.addEventListener('resize', update)
        window.addEventListener('scroll', update, true)

        return () => {
            cancelAnimationFrame(frame)
            window.removeEventListener('resize', update)
            window.removeEventListener('scroll', update, true)
        }
    }, [isOpen, update, ...layoutDeps])

    return { style, placement }
}

export interface FiguresPanelPortalProps {
    anchorRef: RefObject<HTMLElement | null>
    panelRef: RefObject<HTMLDivElement | null>
    isOpen: boolean
    width: number
    layoutDeps?: unknown[]
    className?: string
    onMouseEnter?: () => void
    onMouseLeave?: (event: MouseEvent<HTMLDivElement>) => void
    onBlur?: (event: FocusEvent<HTMLDivElement>) => void
    children: ReactNode
}

export function FiguresPanelPortal({
    anchorRef,
    panelRef,
    isOpen,
    width,
    layoutDeps = [],
    className,
    children,
    onMouseEnter,
    onMouseLeave,
    onBlur,
}: FiguresPanelPortalProps) {
    const { style, placement } = useFixedPanelStyle(anchorRef, panelRef, isOpen, width, layoutDeps)

    if (!isOpen || typeof document === 'undefined') {
        return null
    }

    return createPortal(
        <div
            ref={panelRef as React.RefObject<HTMLDivElement>}
            className={cn(
                selectStyles.figuresPanel,
                selectStyles.figuresPanelPortal,
                placement === 'above' ? selectStyles.figuresPanelAbove : selectStyles.figuresPanelBelow,
                className,
            )}
            style={style}
            tabIndex={-1}
            onMouseEnter={onMouseEnter}
            onMouseLeave={onMouseLeave}
            onBlur={onBlur}
        >
            {children}
        </div>,
        document.body,
    )
}
