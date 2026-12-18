import React, { type ReactNode } from 'react'
import cn from 'classnames'
import selectStyles from './FigureStateSelect.module.css'
import styles from './PreviewTileSelect.module.css'

export interface PreviewTileButtonProps {
    size: number
    title?: string
    active?: boolean
    selected?: boolean
    disabled?: boolean
    className?: string
    style?: React.CSSProperties
    onClick?: (event: React.MouseEvent<HTMLDivElement>) => void
    onMouseEnter?: (event: React.MouseEvent<HTMLDivElement>) => void
    onMouseLeave?: (event: React.MouseEvent<HTMLDivElement>) => void
    children: ReactNode
}

export function PreviewTileButton({
    size,
    title,
    active,
    selected,
    disabled,
    className,
    style,
    onClick,
    onMouseEnter,
    onMouseLeave,
    children,
}: PreviewTileButtonProps) {
    return (
        <div
            className={cn(
                selectStyles.previewTile,
                selectStyles.figureTile,
                active && selectStyles.previewTileActive,
                selected && styles.tileSelected,
                disabled && selectStyles.previewTileDisabled,
                className,
            )}
            style={{ width: size, height: size, ...style }}
            title={title}
            onClick={onClick}
            onMouseEnter={onMouseEnter}
            onMouseLeave={onMouseLeave}
        >
            {children}
        </div>
    )
}

export interface PreviewTileTriggerSingleProps {
    size: number
    title?: string
    disabled?: boolean
    children: ReactNode
}

export function PreviewTileTriggerSingle({
    size,
    title,
    disabled,
    children,
}: PreviewTileTriggerSingleProps) {
    return (
        <button
            type="button"
            className={cn(
                selectStyles.previewTile,
                selectStyles.trigger,
                disabled && selectStyles.previewTileDisabled,
            )}
            style={{ width: size, height: size }}
            title={title}
            disabled={disabled}
        >
            {children}
        </button>
    )
}

export interface PreviewTileTriggerMultiProps {
    isOpen: boolean
    title?: string
    className?: string
    children: ReactNode
}

export function PreviewTileTriggerMulti({
    isOpen,
    title,
    className,
    children,
}: PreviewTileTriggerMultiProps) {
    return (
        <div
            className={cn(
                styles.triggerMulti,
                !isOpen && styles.triggerMultiActive,
                className,
            )}
            title={title}
        >
            {children}
        </div>
    )
}

export interface PreviewTileGridProps {
    size: number
    columns: number
    className?: string
    gridRef?: React.Ref<HTMLDivElement>
    children: ReactNode
}

export function PreviewTileGrid({
    size,
    columns,
    className,
    gridRef,
    children,
}: PreviewTileGridProps) {
    return (
        <div
            ref={gridRef}
            className={cn(selectStyles.figuresPanelScroll, className)}
            style={{ gridTemplateColumns: `repeat(${columns}, ${size}px)` }}
        >
            {children}
        </div>
    )
}

export interface PreviewTileTriggerTileProps {
    size: number
    title?: string
    className?: string
    style?: React.CSSProperties
    'data-entry-index'?: number
    onClick?: (event: React.MouseEvent<HTMLDivElement>) => void
    onPointerDown?: (event: React.PointerEvent<HTMLDivElement>) => void
    onPointerMove?: (event: React.PointerEvent<HTMLDivElement>) => void
    onPointerUp?: (event: React.PointerEvent<HTMLDivElement>) => void
    onPointerCancel?: (event: React.PointerEvent<HTMLDivElement>) => void
    children: ReactNode
}

export function PreviewTileTriggerTile({
    size,
    title,
    className,
    style,
    'data-entry-index': entryIndex,
    onClick,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
    children,
}: PreviewTileTriggerTileProps) {
    return (
        <div
            className={cn(selectStyles.previewTile, styles.triggerTile, className)}
            style={{ width: size, height: size, ...style }}
            title={title}
            data-entry-index={entryIndex}
            onClick={onClick}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel}
        >
            {children}
        </div>
    )
}
