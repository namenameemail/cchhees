import React, {
    FC,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    type FocusEvent,
    type MouseEvent,
} from 'react'
import cn from 'classnames'
import { useGameContext } from '../../context'
import {
    FIGURE_FILTER_ANY,
    FIGURE_FILTER_NONE,
    isConcreteFigureFilter,
    resolveFigureFilterDisplayMode,
} from '../../figureFilter'
import { FigureId } from '../../types/figures'
import { FigureSVG } from '../FigureSVG'
import selectStyles from './FigureStateSelect.module.css'
import { PreviewTileButton } from './PreviewTileSelectParts'
import { PreviewTileGrid } from './PreviewTileSelectParts'
import { PreviewTileTriggerSingle } from './PreviewTileSelectParts'
import { PreviewTileSelectShell } from './PreviewTileSelectShell'
import {
    PREVIEW_TILE_SELECT_COLUMNS,
    computePreviewTilePanelWidth,
} from './previewTileSelectConstants'
import { isRelatedTargetInside } from './useHoverPanel'
import { StatesPanelPortal } from './StatesPanelPortal'

export interface FigureStateSelectProps {
    figureId?: FigureId
    stateIndex?: number
    allowAny?: boolean
    showStatePicker?: boolean
    disabled?: boolean
    onChange: (figureId: FigureId | undefined, stateIndex?: number) => void
    className?: string
    title?: string
}

export const FigureStateSelect: FC<FigureStateSelectProps> = ({
    figureId,
    stateIndex = 0,
    allowAny = false,
    showStatePicker = true,
    disabled = false,
    onChange,
    className,
    title,
}) => {
    const { state } = useGameContext()
    const [statesFigureId, setStatesFigureId] = useState<FigureId | null>(null)
    const [statesPanelHovered, setStatesPanelHovered] = useState(false)

    const figuresScrollRef = useRef<HTMLDivElement>(null)
    const statesPanelRef = useRef<HTMLDivElement>(null)
    const statesTileRef = useRef<HTMLDivElement | null>(null)

    const {
        boardParameters: { cellXDistance, cellYDistance },
        figureCatalog,
    } = state

    const previewSize = useMemo(
        () => Math.min(cellXDistance, cellYDistance),
        [cellXDistance, cellYDistance],
    )

    const panelWidth = useMemo(
        () => computePreviewTilePanelWidth(previewSize, PREVIEW_TILE_SELECT_COLUMNS),
        [previewSize],
    )

    const closeStatesPanel = useCallback(() => {
        setStatesFigureId(null)
        setStatesPanelHovered(false)
        statesTileRef.current = null
    }, [])

    const selectedEntry = useMemo(
        () => (isConcreteFigureFilter(figureId)
            ? figureCatalog.find(entry => entry.id === figureId)
            : undefined),
        [figureCatalog, figureId],
    )

    const resolvedFigureId = selectedEntry ? figureId : undefined

    const filterMode = useMemo(
        () => resolveFigureFilterDisplayMode(figureId, allowAny, selectedEntry != null),
        [figureId, allowAny, selectedEntry],
    )

    const statesEntry = useMemo(
        () => (statesFigureId
            ? figureCatalog.find(entry => entry.id === statesFigureId)
            : undefined),
        [figureCatalog, statesFigureId],
    )

    const resolvedStateIndex = useMemo(() => {
        if (!selectedEntry) {
            return 0
        }

        const maxIndex = selectedEntry.states.length - 1
        const index = Number.isFinite(stateIndex) ? Math.trunc(stateIndex!) : 0

        return Math.min(Math.max(0, index), maxIndex)
    }, [selectedEntry, stateIndex])

    const showStatesOverlay = showStatePicker
        && statesEntry != null
        && statesEntry.states.length > 1

    useEffect(() => {
        if (!statesFigureId) {
            return
        }

        statesPanelRef.current?.focus({ preventScroll: true })
    }, [statesFigureId])

    const handleSelectAny = useCallback((event: MouseEvent, close: () => void) => {
        event.preventDefault()
        event.stopPropagation()
        onChange(FIGURE_FILTER_ANY, undefined)
        close()
    }, [onChange])

    const handleSelectNone = useCallback((event: MouseEvent, close: () => void) => {
        event.preventDefault()
        event.stopPropagation()
        onChange(FIGURE_FILTER_NONE, undefined)
        close()
    }, [onChange])

    const handleFigureMouseEnter = useCallback((
        event: MouseEvent<HTMLDivElement>,
        id: FigureId,
        stateCount: number,
    ) => {
        if (!showStatePicker || stateCount <= 1) {
            return
        }

        statesTileRef.current = event.currentTarget
        setStatesFigureId(id)
    }, [showStatePicker])

    const handleFigureMouseLeave = useCallback((event: MouseEvent<HTMLDivElement>) => {
        if (isRelatedTargetInside(
            event.relatedTarget,
            statesPanelRef.current,
            statesTileRef.current,
        )) {
            return
        }

        if (statesPanelHovered) {
            return
        }

        closeStatesPanel()
    }, [closeStatesPanel, statesPanelHovered])

    const handleStatesPanelBlur = useCallback((event: FocusEvent<HTMLDivElement>) => {
        if (isRelatedTargetInside(
            event.relatedTarget,
            statesPanelRef.current,
            statesTileRef.current,
        )) {
            return
        }

        closeStatesPanel()
    }, [closeStatesPanel])

    const handleStatesPanelMouseEnter = useCallback(() => {
        setStatesPanelHovered(true)
    }, [])

    const handleStatesPanelMouseLeave = useCallback((event: MouseEvent<HTMLDivElement>) => {
        setStatesPanelHovered(false)

        if (isRelatedTargetInside(
            event.relatedTarget,
            statesTileRef.current,
        )) {
            return
        }

        closeStatesPanel()
    }, [closeStatesPanel])

    const handleFigureClick = useCallback((
        event: MouseEvent<HTMLDivElement>,
        id: FigureId,
        stateCount: number,
        close: () => void,
    ) => {
        event.preventDefault()
        event.stopPropagation()
        onChange(id, showStatePicker && stateCount > 1 ? 0 : 0)
        close()
    }, [onChange, showStatePicker])

    const handleStateSelect = useCallback((
        event: MouseEvent,
        id: FigureId,
        index: number,
        close: () => void,
    ) => {
        event.preventDefault()
        event.stopPropagation()
        onChange(id, index)
        close()
    }, [onChange])

    const triggerTitle = title
        ?? (filterMode === 'figure' && resolvedFigureId
            ? `${resolvedFigureId}${showStatePicker ? ` #${resolvedStateIndex}` : ''}`
            : (filterMode === 'any' ? 'любая' : 'никакая'))

    return (
        <PreviewTileSelectShell
            panelWidth={panelWidth}
            layoutDeps={[figureCatalog.length, previewSize, allowAny, statesFigureId]}
            disabled={disabled}
            className={className}
            extraRefs={[statesPanelRef, statesTileRef]}
            onClose={closeStatesPanel}
            renderTrigger={isOpen => (
                <PreviewTileTriggerSingle
                    size={previewSize}
                    title={triggerTitle}
                    disabled={disabled}
                >
                    {filterMode === 'figure' && resolvedFigureId ? (
                        <FigureSVG
                            figureId={resolvedFigureId}
                            stateIndex={resolvedStateIndex}
                            width={previewSize}
                            height={previewSize}
                        />
                    ) : (
                        <span className={selectStyles.filterPlaceholder}>
                            {filterMode === 'any' ? 'all' : '?'}
                        </span>
                    )}
                </PreviewTileTriggerSingle>
            )}
            renderPanel={({ close }) => (
                <>
                    <PreviewTileGrid
                        size={previewSize}
                        columns={PREVIEW_TILE_SELECT_COLUMNS}
                        gridRef={figuresScrollRef}
                    >
                        {allowAny && (
                            <>
                                <PreviewTileButton
                                    size={previewSize}
                                    title="любая"
                                    active={filterMode === 'any'}
                                    onClick={event => handleSelectAny(event, close)}
                                >
                                    <span className={selectStyles.filterPlaceholder}>all</span>
                                </PreviewTileButton>
                                <PreviewTileButton
                                    size={previewSize}
                                    title="никакая"
                                    active={filterMode === 'none'}
                                    onClick={event => handleSelectNone(event, close)}
                                >
                                    <span className={selectStyles.filterPlaceholder}>?</span>
                                </PreviewTileButton>
                            </>
                        )}

                        {figureCatalog.map(entry => {
                            const stateCount = entry.states.length
                            const isStatesOpen = statesFigureId === entry.id
                            const tileStateIndex = resolvedFigureId === entry.id
                                ? resolvedStateIndex
                                : 0

                            return (
                                <PreviewTileButton
                                    key={entry.id}
                                    size={previewSize}
                                    title={showStatePicker && stateCount > 1
                                        ? `${entry.id} — наведите для выбора стейта`
                                        : entry.id}
                                    active={resolvedFigureId === entry.id}
                                    className={cn(
                                        isStatesOpen && showStatePicker && stateCount > 1 && selectStyles.figureTileStatesOpen,
                                    )}
                                    onMouseEnter={event => handleFigureMouseEnter(event, entry.id, stateCount)}
                                    onMouseLeave={handleFigureMouseLeave}
                                    onClick={event => handleFigureClick(event, entry.id, stateCount, close)}
                                >
                                    <FigureSVG
                                        figureId={entry.id}
                                        stateIndex={tileStateIndex}
                                        width={previewSize}
                                        height={previewSize}
                                    />
                                </PreviewTileButton>
                            )
                        })}
                    </PreviewTileGrid>

                    <StatesPanelPortal
                        tileRef={statesTileRef}
                        isOpen={showStatesOverlay}
                        previewSize={previewSize}
                        stateCount={statesEntry?.states.length ?? 0}
                        panelRef={statesPanelRef}
                        layoutDeps={[statesFigureId, previewSize, figureCatalog.length]}
                        onMouseEnter={handleStatesPanelMouseEnter}
                        onMouseLeave={handleStatesPanelMouseLeave}
                        onBlur={handleStatesPanelBlur}
                    >
                        {statesEntry?.states.map((_, index) => (
                            <button
                                key={index}
                                type="button"
                                className={cn(
                                    selectStyles.previewTile,
                                    selectStyles.stateOption,
                                    resolvedFigureId === statesEntry.id
                                    && resolvedStateIndex === index
                                    && selectStyles.previewTileActive,
                                )}
                                style={{ width: previewSize, height: previewSize }}
                                title={`${statesEntry.id} #${index}`}
                                onClick={event => handleStateSelect(
                                    event,
                                    statesEntry.id,
                                    index,
                                    close,
                                )}
                            >
                                <FigureSVG
                                    figureId={statesEntry.id}
                                    stateIndex={index}
                                    width={previewSize}
                                    height={previewSize}
                                />
                            </button>
                        ))}
                    </StatesPanelPortal>
                </>
            )}
        />
    )
}
