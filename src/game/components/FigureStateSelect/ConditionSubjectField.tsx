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
import { ParameterInputComponentProps } from '../../../components/Form1'
import { useGameContext } from '../../context'
import { FigureEventFigureFilter } from '../../types/events'
import { FigureId } from '../../types/figures'
import {
    FIGURE_SUBJECT_HOPPED_OVER,
    FIGURE_SUBJECT_MOVED,
    FIGURE_SUBJECT_STEPPED_ON,
    canonicalizeConditionSubjectEntries,
    clearConcreteFiguresFromSubjectEntries,
    getFigureFilterEntryKey,
    isConditionSubjectAllMode,
    isConcreteFigureFilter,
    isFigureFilterAny,
    removeFigureFromSubjectEntries,
    toggleConditionSubjectFigureAll,
    toggleFigureStateInSubjectEntries,
    toggleSubjectRoleInEntries,
} from '../../figureFilter'
import { FigureSVG } from '../FigureSVG'
import { resolveFigureFilterPreviewSize } from '../../figureCellFit'
import selectStyles from './FigureStateSelect.module.css'
import styles from './FigureFilterArrayField.module.css'
import tileStyles from './PreviewTileSelect.module.css'
import {
    PreviewTileButton,
    PreviewTileGrid,
    PreviewTileTriggerMulti,
    PreviewTileTriggerTile,
} from './PreviewTileSelectParts'
import { PreviewTileSelectShell } from './PreviewTileSelectShell'
import {
    PREVIEW_TILE_SELECT_COLUMNS,
    computePreviewTilePanelWidth,
} from './previewTileSelectConstants'
import { HoppedOverSubjectIcon, MovedSubjectIcon, NearbySubjectIcon, SteppedOnSubjectIcon } from './SubjectRoleIcons'
import { isRelatedTargetInside } from './useHoverPanel'
import { StatesPanelPortal } from './StatesPanelPortal'
import { useTriggerEntryReorder } from './useTriggerEntryReorder'

export type ConditionSubjectRole = 'moved' | 'steppedOn' | 'hoppedOver'

export interface ConditionSubjectFieldProps {
    className?: string
    itemClassName?: string
    title?: string
    allowedRoles?: ConditionSubjectRole[]
    showNearbyToggle?: boolean
    nearbyEnabled?: boolean
    onNearbyToggle?: () => void
    matchMode?: 'any' | 'all'
    onMatchModeChange?: (mode: 'any' | 'all') => void
}

function resolveEntryStateIndex(
    entry: FigureEventFigureFilter,
    stateCount: number,
): number {
    const maxIndex = Math.max(0, stateCount - 1)
    const index = Number.isFinite(entry.stateIndex) ? Math.trunc(entry.stateIndex!) : 0

    return Math.min(Math.max(0, index), maxIndex)
}

export const ConditionSubjectField: FC<ParameterInputComponentProps> = ({
    name,
    value,
    onChange,
    props,
}) => {
    const {
        className,
        itemClassName,
        title,
        allowedRoles,
        showNearbyToggle,
        nearbyEnabled,
        onNearbyToggle,
        matchMode,
        onMatchModeChange,
    } = props as ConditionSubjectFieldProps

    const showMovedRole = !allowedRoles || allowedRoles.includes('moved')
    const showSteppedOnRole = !allowedRoles || allowedRoles.includes('steppedOn')
    const showHoppedOverRole = !allowedRoles || allowedRoles.includes('hoppedOver')

    const { state } = useGameContext()
    const {
        boardParameters: { cellXDistance, cellYDistance },
        figureCatalog,
    } = state

    const entries = useMemo(
        () => canonicalizeConditionSubjectEntries(value as FigureEventFigureFilter[] | undefined),
        [value],
    )

    const isAllMode = useMemo(() => isConditionSubjectAllMode(entries), [entries])

    const hasConcreteFigures = useMemo(
        () => entries.some(entry => isConcreteFigureFilter(entry.figureId)),
        [entries],
    )

    const selectedFigureIds = useMemo(() => {
        if (isAllMode) {
            return new Set<FigureId>()
        }

        return new Set(
            entries
                .filter(entry => isConcreteFigureFilter(entry.figureId))
                .map(entry => entry.figureId),
        )
    }, [entries, isAllMode])

    const hasMovedRole = entries.some(entry => entry.figureId === FIGURE_SUBJECT_MOVED)
    const hasSteppedOnRole = entries.some(entry => entry.figureId === FIGURE_SUBJECT_STEPPED_ON)
    const hasHoppedOverRole = entries.some(entry => entry.figureId === FIGURE_SUBJECT_HOPPED_OVER)

    const [statesFigureId, setStatesFigureId] = useState<FigureId | null>(null)
    const [statesPanelHovered, setStatesPanelHovered] = useState(false)

    const figuresScrollRef = useRef<HTMLDivElement>(null)
    const triggerEntriesRef = useRef<HTMLDivElement>(null)
    const statesPanelRef = useRef<HTMLDivElement>(null)
    const statesTileRef = useRef<HTMLDivElement | null>(null)

    const previewSize = useMemo(
        () => resolveFigureFilterPreviewSize(cellXDistance, cellYDistance),
        [cellXDistance, cellYDistance],
    )

    const panelWidth = useMemo(
        () => computePreviewTilePanelWidth(previewSize, PREVIEW_TILE_SELECT_COLUMNS),
        [previewSize],
    )

    const statesEntry = useMemo(
        () => (statesFigureId
            ? figureCatalog.find(entry => entry.id === statesFigureId)
            : undefined),
        [figureCatalog, statesFigureId],
    )

    const showStatesOverlay = statesEntry != null && statesEntry.states.length > 1

    const selectedStateIndicesForHover = useMemo(() => {
        if (!statesFigureId || !statesEntry) {
            return new Set<number>()
        }

        return new Set(
            entries
                .filter(entry => entry.figureId === statesFigureId)
                .map(entry => resolveEntryStateIndex(entry, statesEntry.states.length)),
        )
    }, [entries, statesEntry, statesFigureId])

    const closeStatesPanel = useCallback(() => {
        setStatesFigureId(null)
        setStatesPanelHovered(false)
        statesTileRef.current = null
    }, [])

    const commitEntries = useCallback((next: FigureEventFigureFilter[]) => {
        onChange(name, canonicalizeConditionSubjectEntries(next))
    }, [name, onChange])

    const handleMatchModeToggle = useCallback((event: MouseEvent) => {
        if (!onMatchModeChange) {
            return
        }

        event.preventDefault()
        event.stopPropagation()
        onMatchModeChange(matchMode === 'all' ? 'any' : 'all')
    }, [matchMode, onMatchModeChange])

    const { getTileProps } = useTriggerEntryReorder({
        entries,
        enabled: entries.length >= 2,
        containerRef: triggerEntriesRef,
        onReorder: commitEntries,
    })

    const handleSelectAll = useCallback((event: MouseEvent) => {
        event.preventDefault()
        event.stopPropagation()
        commitEntries(toggleConditionSubjectFigureAll(entries))
        closeStatesPanel()
    }, [closeStatesPanel, commitEntries, entries])

    const handleClearFigures = useCallback((event: MouseEvent) => {
        event.preventDefault()
        event.stopPropagation()
        commitEntries(clearConcreteFiguresFromSubjectEntries(entries))
        closeStatesPanel()
    }, [closeStatesPanel, commitEntries, entries])

    const handleToggleRole = useCallback((
        event: MouseEvent,
        role: typeof FIGURE_SUBJECT_MOVED | typeof FIGURE_SUBJECT_STEPPED_ON | typeof FIGURE_SUBJECT_HOPPED_OVER,
    ) => {
        event.preventDefault()
        event.stopPropagation()
        commitEntries(toggleSubjectRoleInEntries(entries, role))
        closeStatesPanel()
    }, [closeStatesPanel, commitEntries, entries])

    const handleToggleFigureState = useCallback((
        figureId: FigureId,
        stateIndex: number,
        options?: { keepStatesOpen?: boolean },
    ) => {
        const next = toggleFigureStateInSubjectEntries(entries, figureId, stateIndex)
        commitEntries(next)

        if (!options?.keepStatesOpen) {
            closeStatesPanel()
        }
    }, [closeStatesPanel, commitEntries, entries])

    const handleRemoveFigureStates = useCallback((figureId: FigureId) => {
        commitEntries(removeFigureFromSubjectEntries(entries, figureId))
    }, [commitEntries, entries])

    useEffect(() => {
        if (!statesFigureId) {
            return
        }

        statesPanelRef.current?.focus({ preventScroll: true })
    }, [statesFigureId])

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

    const handleUnselectedFigureClick = useCallback((
        event: MouseEvent<HTMLDivElement>,
        id: FigureId,
    ) => {
        event.preventDefault()
        event.stopPropagation()
        handleToggleFigureState(id, 0, { keepStatesOpen: true })
    }, [handleToggleFigureState])

    const handleFigureMouseEnter = useCallback((
        event: MouseEvent<HTMLDivElement>,
        id: FigureId,
        stateCount: number,
    ) => {
        if (stateCount <= 1) {
            return
        }

        statesTileRef.current = event.currentTarget
        setStatesFigureId(id)
    }, [])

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

    const handleStateSelect = useCallback((
        event: MouseEvent,
        id: FigureId,
        index: number,
    ) => {
        event.preventDefault()
        event.stopPropagation()
        handleToggleFigureState(id, index, { keepStatesOpen: true })
    }, [handleToggleFigureState])

    const handleSelectedFigureClick = useCallback((
        event: MouseEvent<HTMLDivElement>,
        id: FigureId,
    ) => {
        event.preventDefault()
        event.stopPropagation()
        handleRemoveFigureStates(id)
        closeStatesPanel()
    }, [closeStatesPanel, handleRemoveFigureStates])

    const renderTriggerTile = (entry: FigureEventFigureFilter, index: number) => {
        const reorderProps = getTileProps(index)
        const tileClassName = cn(
            itemClassName,
            reorderProps && tileStyles.triggerTileDraggable,
            reorderProps?.isDragging && tileStyles.triggerTileDragging,
            reorderProps?.isDropTarget && tileStyles.triggerTileDropTarget,
        )

        if (entry.figureId === FIGURE_SUBJECT_MOVED) {
            return (
                <PreviewTileTriggerTile
                    key={`moved-${index}`}
                    size={previewSize}
                    className={tileClassName}
                    title="наступающая"
                    data-entry-index={index}
                    onPointerDown={reorderProps?.onPointerDown}
                    onPointerMove={reorderProps?.onPointerMove}
                    onPointerUp={reorderProps?.onPointerUp}
                    onPointerCancel={reorderProps?.onPointerCancel}
                >
                    <MovedSubjectIcon size={previewSize * 0.75} />
                </PreviewTileTriggerTile>
            )
        }

        if (entry.figureId === FIGURE_SUBJECT_STEPPED_ON) {
            return (
                <PreviewTileTriggerTile
                    key={`stepped-${index}`}
                    size={previewSize}
                    className={tileClassName}
                    title="наступаемая"
                    data-entry-index={index}
                    onPointerDown={reorderProps?.onPointerDown}
                    onPointerMove={reorderProps?.onPointerMove}
                    onPointerUp={reorderProps?.onPointerUp}
                    onPointerCancel={reorderProps?.onPointerCancel}
                >
                    <SteppedOnSubjectIcon size={previewSize * 0.75} />
                </PreviewTileTriggerTile>
            )
        }

        if (entry.figureId === FIGURE_SUBJECT_HOPPED_OVER) {
            return (
                <PreviewTileTriggerTile
                    key={`hopped-${index}`}
                    size={previewSize}
                    className={tileClassName}
                    title="перепрыгнутая"
                    data-entry-index={index}
                    onPointerDown={reorderProps?.onPointerDown}
                    onPointerMove={reorderProps?.onPointerMove}
                    onPointerUp={reorderProps?.onPointerUp}
                    onPointerCancel={reorderProps?.onPointerCancel}
                >
                    <HoppedOverSubjectIcon size={previewSize * 0.75} />
                </PreviewTileTriggerTile>
            )
        }

        if (isFigureFilterAny(entry.figureId)) {
            return (
                <PreviewTileTriggerTile
                    key={`all-${index}`}
                    size={previewSize}
                    className={tileClassName}
                    title="любая — снять"
                    data-entry-index={index}
                    onClick={handleSelectAll}
                    onPointerDown={reorderProps?.onPointerDown}
                    onPointerMove={reorderProps?.onPointerMove}
                    onPointerUp={reorderProps?.onPointerUp}
                    onPointerCancel={reorderProps?.onPointerCancel}
                >
                    <span className={selectStyles.filterPlaceholder}>all</span>
                </PreviewTileTriggerTile>
            )
        }

        const catalogEntry = figureCatalog.find(item => item.id === entry.figureId)

        if (!catalogEntry) {
            return null
        }

        const stateIndex = resolveEntryStateIndex(entry, catalogEntry.states.length)

        return (
            <PreviewTileTriggerTile
                key={`${getFigureFilterEntryKey(entry)}-${index}`}
                size={previewSize}
                className={tileClassName}
                title={`${catalogEntry.id}${catalogEntry.states.length > 1 ? ` #${stateIndex}` : ''}`}
                data-entry-index={index}
                onPointerDown={reorderProps?.onPointerDown}
                onPointerMove={reorderProps?.onPointerMove}
                onPointerUp={reorderProps?.onPointerUp}
                onPointerCancel={reorderProps?.onPointerCancel}
            >
                <FigureSVG
                    figureId={catalogEntry.id}
                    stateIndex={stateIndex}
                    width={previewSize}
                    height={previewSize}
                />
            </PreviewTileTriggerTile>
        )
    }

    return (
        <PreviewTileSelectShell
            panelWidth={panelWidth}
            layoutDeps={[figureCatalog.length, previewSize, statesFigureId]}
            className={cn(styles.root, className)}
            extraRefs={[statesPanelRef, statesTileRef]}
            onClose={closeStatesPanel}
            renderTrigger={isOpen => (
                <PreviewTileTriggerMulti isOpen={isOpen} title={title}>
                    <div ref={triggerEntriesRef} className={tileStyles.triggerEntriesRow}>
                        {entries.map((entry, index) => renderTriggerTile(entry, index))}
                    </div>
                    {nearbyEnabled && (
                        <PreviewTileTriggerTile
                            size={previewSize}
                            className={itemClassName}
                            title="фигуры рядом"
                        >
                            <NearbySubjectIcon size={previewSize * 0.75} />
                        </PreviewTileTriggerTile>
                    )}
                    {onMatchModeChange && entries.length > 1 && (
                        <PreviewTileTriggerTile
                            size={previewSize}
                            className={itemClassName}
                            title={matchMode === 'all'
                                ? 'все совпадают (нажми для ИЛИ)'
                                : 'любой совпадает (нажми для И)'}
                            onClick={handleMatchModeToggle}
                        >
                            <span className={selectStyles.filterPlaceholder}>
                                {matchMode === 'all' ? '&' : 'or'}
                            </span>
                        </PreviewTileTriggerTile>
                    )}
                </PreviewTileTriggerMulti>
            )}
            renderPanel={() => (
                <>
                    <PreviewTileGrid
                        size={previewSize}
                        columns={PREVIEW_TILE_SELECT_COLUMNS}
                        gridRef={figuresScrollRef}
                    >
                        <PreviewTileButton
                            size={previewSize}
                            title="наступающая"
                            selected={hasMovedRole}
                            style={{ display: showMovedRole ? undefined : 'none' }}
                            onClick={event => handleToggleRole(event, FIGURE_SUBJECT_MOVED)}
                        >
                            <MovedSubjectIcon size={previewSize * 0.75} />
                        </PreviewTileButton>

                        <PreviewTileButton
                            size={previewSize}
                            title="наступаемая"
                            selected={hasSteppedOnRole}
                            style={{ display: showSteppedOnRole ? undefined : 'none' }}
                            onClick={event => handleToggleRole(event, FIGURE_SUBJECT_STEPPED_ON)}
                        >
                            <SteppedOnSubjectIcon size={previewSize * 0.75} />
                        </PreviewTileButton>

                        <PreviewTileButton
                            size={previewSize}
                            title="перепрыгнутая"
                            selected={hasHoppedOverRole}
                            style={{ display: showHoppedOverRole ? undefined : 'none' }}
                            onClick={event => handleToggleRole(event, FIGURE_SUBJECT_HOPPED_OVER)}
                        >
                            <HoppedOverSubjectIcon size={previewSize * 0.75} />
                        </PreviewTileButton>

                        {showNearbyToggle && (
                            <PreviewTileButton
                                size={previewSize}
                                title="фигуры рядом"
                                selected={nearbyEnabled}
                                onClick={event => {
                                    event.preventDefault()
                                    event.stopPropagation()
                                    onNearbyToggle?.()
                                }}
                            >
                                <NearbySubjectIcon size={previewSize * 0.75} />
                            </PreviewTileButton>
                        )}

                        <PreviewTileButton
                            size={previewSize}
                            title="любая"
                            active={isAllMode}
                            onClick={handleSelectAll}
                        >
                            <span className={selectStyles.filterPlaceholder}>all</span>
                        </PreviewTileButton>

                        <PreviewTileButton
                            size={previewSize}
                            title="не задано"
                            active={!isAllMode && !hasConcreteFigures}
                            onClick={handleClearFigures}
                        >
                            <span className={selectStyles.filterPlaceholder}>?</span>
                        </PreviewTileButton>

                        {onMatchModeChange && entries.length > 1 && (
                            <PreviewTileButton
                                size={previewSize}
                                title={matchMode === 'all' ? 'все совпадают (нажми для ИЛИ)' : 'любой совпадает (нажми для И)'}
                                active={matchMode === 'all'}
                                onClick={handleMatchModeToggle}
                            >
                                <span className={selectStyles.filterPlaceholder}>
                                    {matchMode === 'all' ? '&' : 'or'}
                                </span>
                            </PreviewTileButton>
                        )}

                        {figureCatalog.map(entry => {
                            const stateCount = entry.states.length
                            const figureEntries = isAllMode
                                ? []
                                : entries.filter(item => item.figureId === entry.id)
                            const isSelected = selectedFigureIds.has(entry.id)
                            const isStatesOpen = statesFigureId === entry.id
                            const previewEntry = figureEntries[0]
                            const tileStateIndex = previewEntry
                                ? resolveEntryStateIndex(previewEntry, stateCount)
                                : 0

                            return (
                                <PreviewTileButton
                                    key={entry.id}
                                    size={previewSize}
                                    title={isSelected ? `${entry.id} — убрать все состояния` : entry.id}
                                    selected={isSelected}
                                    className={cn(
                                        isStatesOpen && stateCount > 1 && selectStyles.figureTileStatesOpen,
                                    )}
                                    onMouseEnter={event => handleFigureMouseEnter(
                                        event,
                                        entry.id,
                                        stateCount,
                                    )}
                                    onMouseLeave={handleFigureMouseLeave}
                                    onClick={event => {
                                        if (isSelected) {
                                            handleSelectedFigureClick(event, entry.id)
                                            return
                                        }

                                        handleUnselectedFigureClick(event, entry.id)
                                    }}
                                >
                                    <FigureSVG
                                        figureId={entry.id}
                                        stateIndex={tileStateIndex}
                                        width={previewSize}
                                        height={previewSize}
                                        highlightSelection={isSelected}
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
                        {statesEntry?.states.map((_, index) => {
                            const isStateSelected = selectedStateIndicesForHover.has(index)

                            return (
                                <button
                                    key={index}
                                    type="button"
                                    className={cn(
                                        selectStyles.previewTile,
                                        selectStyles.stateOption,
                                        isStateSelected && tileStyles.stateOptionSelected,
                                    )}
                                    style={{ width: previewSize, height: previewSize }}
                                    title={`${statesEntry.id} #${index}${isStateSelected ? ' — убрать' : ''}`}
                                    onClick={event => handleStateSelect(
                                        event,
                                        statesEntry.id,
                                        index,
                                    )}
                                >
                                    <FigureSVG
                                        figureId={statesEntry.id}
                                        stateIndex={index}
                                        width={previewSize}
                                        height={previewSize}
                                        highlightSelection={isStateSelected}
                                    />
                                </button>
                            )
                        })}
                    </StatesPanelPortal>
                </>
            )}
        />
    )
}
