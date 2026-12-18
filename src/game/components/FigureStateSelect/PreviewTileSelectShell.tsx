import React, { type FocusEvent, type MouseEvent, type ReactNode, type RefObject } from 'react'
import cn from 'classnames'
import selectStyles from './FigureStateSelect.module.css'
import styles from './PreviewTileSelect.module.css'
import { FiguresPanelPortal } from './FiguresPanelPortal'
import { useHoverPanel } from './useHoverPanel'

export interface PreviewTileSelectShellProps {
    panelWidth: number
    layoutDeps?: unknown[]
    disabled?: boolean
    className?: string
    extraRefs?: Array<RefObject<HTMLElement | null> | { current: HTMLElement | null }>
    onClose?: () => void
    renderTrigger: (isOpen: boolean) => ReactNode
    renderPanel: (ctx: {
        panelRef: RefObject<HTMLDivElement | null>
        close: () => void
    }) => ReactNode
    onPanelBlur?: (event: FocusEvent<HTMLDivElement>) => void
}

export function PreviewTileSelectShell({
    panelWidth,
    layoutDeps = [],
    disabled = false,
    className,
    extraRefs = [],
    onClose,
    renderTrigger,
    renderPanel,
    onPanelBlur,
}: PreviewTileSelectShellProps) {
    const hover = useHoverPanel({ disabled, extraRefs, onClose })

    const handlePanelBlur = (event: FocusEvent<HTMLDivElement>) => {
        hover.onPanelBlur(event)
        onPanelBlur?.(event)
    }

    const handlePanelMouseLeave = (event: MouseEvent<HTMLDivElement>) => {
        hover.onPanelMouseLeave(event)
    }

    return (
        <div
            ref={hover.rootRef}
            className={cn(selectStyles.root, disabled && selectStyles.rootDisabled, styles.root, className)}
            onMouseEnter={hover.onRootMouseEnter}
            onMouseLeave={hover.onRootMouseLeave}
        >
            {renderTrigger(hover.isOpen)}

            {hover.isOpen && (
                <FiguresPanelPortal
                    anchorRef={hover.rootRef}
                    panelRef={hover.panelRef}
                    isOpen={hover.isOpen}
                    width={panelWidth}
                    layoutDeps={layoutDeps}
                    onMouseEnter={hover.onPanelMouseEnter}
                    onMouseLeave={handlePanelMouseLeave}
                    onBlur={handlePanelBlur}
                >
                    {renderPanel({ panelRef: hover.panelRef, close: hover.close })}
                </FiguresPanelPortal>
            )}
        </div>
    )
}
