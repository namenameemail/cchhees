import React, { useCallback, useMemo } from 'react'
import { useGameContext } from '../../context'
import { resolveFigureFilterPreviewSize } from '../../figureCellFit'
import {
    PreviewTileButton,
    PreviewTileGrid,
    PreviewTileTriggerMulti,
    PreviewTileTriggerSingle,
    PreviewTileTriggerTile,
} from './PreviewTileSelectParts'
import { PreviewTileSelectShell } from './PreviewTileSelectShell'
import selectStyles from './FigureStateSelect.module.css'
import {
    PREVIEW_TILE_SELECT_COLUMNS,
    computePreviewTilePanelWidth,
} from './previewTileSelectConstants'

export interface PreviewTileSelectOption<T extends string = string> {
    id: T
    title: string
    render: (size: number) => React.ReactNode
}

export type PreviewTileSelectSingleProps<T extends string = string> = {
    mode: 'single'
    options: PreviewTileSelectOption<T>[]
    value: T
    onChange: (value: T) => void
    columns?: number
    closeOnSelect?: boolean
    disabled?: boolean
    className?: string
    previewSize?: number
}

export type PreviewTileSelectMultipleProps<T extends string = string> = {
    mode: 'multiple'
    options: PreviewTileSelectOption<T>[]
    value: T[]
    onChange: (value: T[]) => void
    columns?: number
    closeOnSelect?: boolean
    disabled?: boolean
    className?: string
    previewSize?: number
}

export type PreviewTileSelectProps<T extends string = string> =
    | PreviewTileSelectSingleProps<T>
    | PreviewTileSelectMultipleProps<T>

export function PreviewTileSelect<T extends string = string>(props: PreviewTileSelectProps<T>) {
    const {
        mode,
        options,
        onChange,
        columns = PREVIEW_TILE_SELECT_COLUMNS,
        closeOnSelect = mode === 'single',
        disabled = false,
        className,
        previewSize: previewSizeProp,
    } = props

    const { state: { boardParameters: { cellXDistance, cellYDistance } } } = useGameContext()
    const previewSize = previewSizeProp ?? resolveFigureFilterPreviewSize(cellXDistance, cellYDistance)

    const panelWidth = useMemo(
        () => computePreviewTilePanelWidth(previewSize, columns),
        [previewSize, columns],
    )

    const singleValue = mode === 'single' ? props.value : undefined
    const multipleValue = mode === 'multiple' ? props.value : []

    const selectedSet = useMemo(() => {
        if (mode === 'single') {
            return new Set<T>(singleValue != null ? [singleValue] : [])
        }

        return new Set(multipleValue)
    }, [mode, multipleValue, singleValue])

    const resolvedSingleValue = mode === 'single'
        ? (options.some(option => option.id === singleValue) ? singleValue! : options[0]?.id)
        : undefined

    const handleSelect = useCallback((id: T, close: () => void) => {
        if (mode === 'single') {
            ;(onChange as (value: T) => void)(id)

            if (closeOnSelect) {
                close()
            }

            return
        }

        const current = multipleValue
        const next = selectedSet.has(id)
            ? current.filter(item => item !== id)
            : [...current, id]

        ;(onChange as (value: T[]) => void)(next)

        if (closeOnSelect) {
            close()
        }
    }, [closeOnSelect, mode, multipleValue, onChange, selectedSet])

    const renderTrigger = useCallback((isOpen: boolean) => {
        if (mode === 'single') {
            const selected = options.find(option => option.id === resolvedSingleValue) ?? options[0]

            return (
                <PreviewTileTriggerSingle
                    size={previewSize}
                    title={selected?.title}
                    disabled={disabled}
                >
                    {selected?.render(previewSize * 0.75)}
                </PreviewTileTriggerSingle>
            )
        }

        const selectedOptions = options.filter(option => selectedSet.has(option.id))

        return (
            <PreviewTileTriggerMulti isOpen={isOpen}>
                {selectedOptions.length === 0 ? (
                    <PreviewTileTriggerTile size={previewSize} title="не задано">
                        <span className={selectStyles.filterPlaceholder}>?</span>
                    </PreviewTileTriggerTile>
                ) : (
                    selectedOptions.map(option => (
                        <PreviewTileTriggerTile
                            key={option.id}
                            size={previewSize}
                            title={option.title}
                        >
                            {option.render(previewSize)}
                        </PreviewTileTriggerTile>
                    ))
                )}
            </PreviewTileTriggerMulti>
        )
    }, [disabled, mode, options, previewSize, resolvedSingleValue, selectedSet])

    const renderPanel = useCallback(({ close }: { close: () => void }) => (
        <PreviewTileGrid size={previewSize} columns={columns}>
            {options.map(option => {
                const isSelected = selectedSet.has(option.id)

                return (
                    <PreviewTileButton
                        key={option.id}
                        size={previewSize}
                        title={option.title}
                        active={mode === 'single' && isSelected}
                        selected={mode === 'multiple' && isSelected}
                        onClick={() => handleSelect(option.id, close)}
                    >
                        {option.render(previewSize * 0.75)}
                    </PreviewTileButton>
                )
            })}
        </PreviewTileGrid>
    ), [columns, handleSelect, mode, options, previewSize, selectedSet])

    return (
        <PreviewTileSelectShell
            panelWidth={panelWidth}
            layoutDeps={[options.length, previewSize, columns, mode, singleValue, multipleValue]}
            disabled={disabled}
            className={className}
            renderTrigger={renderTrigger}
            renderPanel={renderPanel}
        />
    )
}
