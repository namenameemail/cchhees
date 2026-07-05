import React, { FC, useCallback, useRef, useState } from 'react'
import cn from 'classnames'
import { ParameterInputComponentProps } from '../../components/Form1'
import { Form1FieldConfig } from '../../components/Form1/types'
import { ParameterTypes } from '../../components/Form1/types'
import { FigureId } from '../types/figures'
import { FigureEventCondition, FigureEventConditionParams, FigureEventConditionType, MovePhase } from '../types/events'
import {
    ConditionContext,
    getConditionTypesForContext,
} from '../events/conditions/conditionContexts'
import {
    createConditionSubjectWithMatchModeFieldConfig,
    createFigureFilterArrayFieldConfig,
    createFigureFilterArrayWithMatchModeFieldConfig,
} from './FigureStateSelect/FigureStateSelectField'
import { conditionTypeIcons } from './FigureStateSelect/ConditionTypeIcons'
import {
    MovePhaseAfterIcon,
    MovePhaseBeforeIcon,
    MovePhaseEnteredIcon,
    MovePhaseLeftIcon,
} from './FigureStateSelect/MovePhaseIcons'
import { FiguresPanelPortal } from './FigureStateSelect/FiguresPanelPortal'
import { createFigureAreaGridFieldConfig } from './FigureAreaGrid/FigureAreaGridField'
import { createDxDyAreaGridFieldConfig } from './FigureAreaGrid/DxDyAreaGridField'
import { createTeamOrientFieldConfig } from './TeamOrientToggle'
import { createBoardAreaCellsGridFieldConfig } from './BoardAreaSelect/BoardAreaCellsGridField'
import { ConditionNegatedTile } from './FigureStateSelect/ConditionNegatedTile'
import { useGameContext } from '../context'
import { resolveFigureFilterPreviewSize } from '../figureCellFit'
import { FIGURE_FILTER_ANY, FIGURE_SUBJECT_MOVED } from '../figureFilter'
import formStyles from './FigureParametersForm/styles.module.css'
import selectStyles from './FigureStateSelect/FigureStateSelect.module.css'

const figureEventConditionTypeLabels: Record<FigureEventConditionType, string> = {
    [FigureEventConditionType.inBoardArea]: 'находится в области доски',
    [FigureEventConditionType.inFigureArea]: 'находится в области фигуры',
    [FigureEventConditionType.movedBy]: 'сдвинулась на',
    [FigureEventConditionType.isFigure]: 'является',
    [FigureEventConditionType.isNotFigure]: 'не является',
    [FigureEventConditionType.exitedBoard]: 'вышла за границу доски',
    [FigureEventConditionType.hoppedOverFigures]: 'перепрыгнула фигуры',
    [FigureEventConditionType.hasFigureInArea]: 'имеет фигуру в области',
}

const movePhaseOptions = ['before', 'after', 'entered', 'left'] as const
const movePhaseOptionLabels: Record<typeof movePhaseOptions[number], string> = {
    before: 'до хода',
    after: 'после хода',
    entered: 'вошла',
    left: 'вышла',
}

const movePhaseIcons: Record<typeof movePhaseOptions[number], FC<{ size: number }>> = {
    before: MovePhaseBeforeIcon,
    after: MovePhaseAfterIcon,
    entered: MovePhaseEnteredIcon,
    left: MovePhaseLeftIcon,
}

function isRelatedTargetInside(
    related: EventTarget | null,
    ...containers: Array<HTMLElement | null | undefined>
): boolean {
    if (!related || !(related instanceof Node)) {
        return false
    }

    return containers.some(container => container?.contains(related))
}

const TILE_PANEL_GAP = 4
const TILE_PANEL_PADDING = 4
const CONDITION_TYPE_PANEL_COLUMNS = 4

/** Collapsed trigger tile showing the current value; hovering opens a panel of all 4 options — same interaction as the figure/state pickers. */
const MovePhaseTileSelect: FC<ParameterInputComponentProps> = ({ name, value, onChange }) => {
    const { state: { boardParameters } } = useGameContext()
    const previewSize = resolveFigureFilterPreviewSize(boardParameters.cellXDistance, boardParameters.cellYDistance)

    const [rootHovered, setRootHovered] = useState(false)
    const [panelHovered, setPanelHovered] = useState(false)
    const rootRef = useRef<HTMLDivElement>(null)
    const panelRef = useRef<HTMLDivElement>(null)

    const isOpen = rootHovered || panelHovered

    const closePanel = useCallback(() => {
        setRootHovered(false)
        setPanelHovered(false)
    }, [])

    const handleRootMouseEnter = useCallback(() => setRootHovered(true), [])
    const handleRootMouseLeave = useCallback((event: React.MouseEvent<HTMLDivElement>) => {
        if (isRelatedTargetInside(event.relatedTarget, rootRef.current, panelRef.current)) {
            return
        }
        closePanel()
    }, [closePanel])

    const handlePanelMouseEnter = useCallback(() => setPanelHovered(true), [])
    const handlePanelMouseLeave = useCallback((event: React.MouseEvent<HTMLDivElement>) => {
        if (isRelatedTargetInside(event.relatedTarget, rootRef.current, panelRef.current)) {
            return
        }
        closePanel()
    }, [closePanel])

    const handleSelect = useCallback((option: MovePhase) => {
        onChange(name, option)
        closePanel()
    }, [name, onChange, closePanel])

    const selectedOption = (movePhaseOptions as readonly string[]).includes(value)
        ? (value as typeof movePhaseOptions[number])
        : 'after'
    const SelectedIcon = movePhaseIcons[selectedOption]
    const panelWidth = previewSize * movePhaseOptions.length
        + TILE_PANEL_GAP * (movePhaseOptions.length - 1)
        + TILE_PANEL_PADDING * 2

    return (
        <div
            ref={rootRef}
            className={selectStyles.root}
            onMouseEnter={handleRootMouseEnter}
            onMouseLeave={handleRootMouseLeave}
        >
            <div
                className={cn(selectStyles.previewTile, selectStyles.trigger)}
                style={{ width: previewSize, height: previewSize }}
                title={movePhaseOptionLabels[selectedOption]}
            >
                <SelectedIcon size={previewSize * 0.75} />
            </div>
            <FiguresPanelPortal
                anchorRef={rootRef}
                panelRef={panelRef}
                isOpen={isOpen}
                width={panelWidth}
                onMouseEnter={handlePanelMouseEnter}
                onMouseLeave={handlePanelMouseLeave}
            >
                <div
                    className={formStyles.figureFilterArray}
                    style={{ padding: TILE_PANEL_PADDING, gap: TILE_PANEL_GAP }}
                >
                    {movePhaseOptions.map(option => {
                        const Icon = movePhaseIcons[option]
                        return (
                            <div
                                key={option}
                                className={cn(
                                    selectStyles.previewTile,
                                    option === selectedOption && selectStyles.previewTileActive,
                                )}
                                style={{ width: previewSize, height: previewSize }}
                                title={movePhaseOptionLabels[option]}
                                onClick={() => handleSelect(option)}
                            >
                                <Icon size={previewSize * 0.75} />
                            </div>
                        )
                    })}
                </div>
            </FiguresPanelPortal>
        </div>
    )
}

const ManualCheckbox: FC<ParameterInputComponentProps> = ({ name, value, onChange, props }) => {
    const checked = value !== false
    const text = (props as { text?: string } | undefined)?.text ?? ''

    return (
        <label className={formStyles.svgManualCheckbox}>
            <input
                type="checkbox"
                checked={checked}
                onChange={event => onChange(name, event.target.checked)}
            />
            <span>{text}</span>
        </label>
    )
}

/**
 * Смена типа условия должна атомарно сбросить params под новый тип
 * (иначе normalizeFigureEventConditionParams не распознает старую форму params
 * и вся строка условия молча дропнется при нормализации). Делаем это здесь,
 * в момент реального изменения, а не пост-фактум диффом всего массива условий —
 * такой дифф не может надёжно отличить "поменялся тип" от "отредактировали params".
 */
const ConditionTypeTileSelect: FC<ParameterInputComponentProps> = ({
    name,
    value,
    onChange,
    onFieldsChange,
    props,
}) => {
    const { state: { boardParameters } } = useGameContext()
    const previewSize = resolveFigureFilterPreviewSize(boardParameters.cellXDistance, boardParameters.cellYDistance)

    const options = (props?.options ?? []) as FigureEventConditionType[]
    const optionLabels = (props?.optionLabels ?? {}) as Record<FigureEventConditionType, string>

    const [rootHovered, setRootHovered] = useState(false)
    const [panelHovered, setPanelHovered] = useState(false)
    const rootRef = useRef<HTMLDivElement>(null)
    const panelRef = useRef<HTMLDivElement>(null)

    const isOpen = rootHovered || panelHovered

    const closePanel = useCallback(() => {
        setRootHovered(false)
        setPanelHovered(false)
    }, [])

    const handleRootMouseEnter = useCallback(() => setRootHovered(true), [])
    const handleRootMouseLeave = useCallback((event: React.MouseEvent<HTMLDivElement>) => {
        if (isRelatedTargetInside(event.relatedTarget, rootRef.current, panelRef.current)) {
            return
        }
        closePanel()
    }, [closePanel])

    const handlePanelMouseEnter = useCallback(() => setPanelHovered(true), [])
    const handlePanelMouseLeave = useCallback((event: React.MouseEvent<HTMLDivElement>) => {
        if (isRelatedTargetInside(event.relatedTarget, rootRef.current, panelRef.current)) {
            return
        }
        closePanel()
    }, [closePanel])

    const handleSelect = useCallback((nextType: FigureEventConditionType) => {
        if (onFieldsChange) {
            onFieldsChange({ type: nextType, params: getDefaultConditionParamsForType(nextType) })
        } else {
            onChange(name, nextType)
        }
        closePanel()
    }, [closePanel, name, onChange, onFieldsChange])

    const selectedType = options.includes(value as FigureEventConditionType)
        ? (value as FigureEventConditionType)
        : options[0]
    const SelectedIcon = selectedType ? conditionTypeIcons[selectedType] : null
    const panelWidth = previewSize * CONDITION_TYPE_PANEL_COLUMNS
        + TILE_PANEL_GAP * (CONDITION_TYPE_PANEL_COLUMNS - 1)
        + TILE_PANEL_PADDING * 2

    return (
        <div
            ref={rootRef}
            className={selectStyles.root}
            onMouseEnter={handleRootMouseEnter}
            onMouseLeave={handleRootMouseLeave}
        >
            <div
                className={cn(selectStyles.previewTile, selectStyles.trigger)}
                style={{ width: previewSize, height: previewSize }}
                title={selectedType ? (optionLabels[selectedType] ?? selectedType) : undefined}
            >
                {SelectedIcon && <SelectedIcon size={previewSize * 0.75} />}
            </div>
            <FiguresPanelPortal
                anchorRef={rootRef}
                panelRef={panelRef}
                isOpen={isOpen}
                width={panelWidth}
                layoutDeps={[options.length, previewSize]}
                onMouseEnter={handlePanelMouseEnter}
                onMouseLeave={handlePanelMouseLeave}
            >
                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: `repeat(${CONDITION_TYPE_PANEL_COLUMNS}, ${previewSize}px)`,
                        gap: TILE_PANEL_GAP,
                        padding: TILE_PANEL_PADDING,
                    }}
                >
                    {options.map(option => {
                        const Icon = conditionTypeIcons[option]
                        return (
                            <div
                                key={option}
                                className={cn(
                                    selectStyles.previewTile,
                                    option === selectedType && selectStyles.previewTileActive,
                                )}
                                style={{ width: previewSize, height: previewSize }}
                                title={optionLabels[option] ?? option}
                                onClick={() => handleSelect(option)}
                            >
                                <Icon size={previewSize * 0.75} />
                            </div>
                        )
                    })}
                </div>
            </FiguresPanelPortal>
        </div>
    )
}

function getDefaultConditionParams(type: FigureEventConditionType): FigureEventConditionParams {
    switch (type) {
        case FigureEventConditionType.hoppedOverFigures:
        case FigureEventConditionType.hasFigureInArea:
            return { figures: [{ figureId: FIGURE_FILTER_ANY }], matchMode: 'any', movePhase: 'after' }
        case FigureEventConditionType.isFigure:
        case FigureEventConditionType.isNotFigure:
            return { figures: [{ figureId: FIGURE_FILTER_ANY }] }
        case FigureEventConditionType.movedBy:
            return { dx: 1, dy: 0 }
        case FigureEventConditionType.inBoardArea:
            return { cells: [{ x: 1, y: 1 }], movePhase: 'after' }
        case FigureEventConditionType.inFigureArea:
            return { includePassive: true, movePhase: 'after' }
        default:
            return {}
    }
}

export function getDefaultConditionParamsForType(type: FigureEventConditionType): FigureEventConditionParams {
    const defaults = getDefaultConditionParams(type)

    if (type === FigureEventConditionType.hasFigureInArea) {
        return {
            ...defaults,
            cells: [{ x: 0, y: 1 }],
            orientToTeamDirection: true,
        }
    }

    return defaults
}

function withTeamOrient(
    fields: Form1FieldConfig<Record<string, unknown>>[],
    ownerFigureId?: FigureId,
    title?: string,
): Form1FieldConfig<Record<string, unknown>>[] {
    return [createTeamOrientFieldConfig({ title, ownerFigureId }), ...fields]
}

function createMovePhaseFieldConfig(): Form1FieldConfig<Record<string, unknown>> {
    return {
        name: 'movePhase',
        Component: MovePhaseTileSelect,
        props: {},
    }
}

function withMovePhase(
    fields: Form1FieldConfig<Record<string, unknown>>[],
): Form1FieldConfig<Record<string, unknown>>[] {
    return [createMovePhaseFieldConfig(), ...fields]
}

function getConditionParamsConfig(
    type: FigureEventConditionType,
    ownerFigureId?: FigureId,
    context?: ConditionContext,
    params?: FigureEventCondition['params'],
) {
    switch (type) {
        case FigureEventConditionType.inBoardArea:
            return withMovePhase(withTeamOrient([
                createBoardAreaCellsGridFieldConfig('cells', { className: formStyles.figureAreaGridField }),
            ], ownerFigureId))
        case FigureEventConditionType.inFigureArea: {
            const movePhase = (params as { movePhase?: string } | undefined)?.movePhase ?? 'after'
            const showIncludePassive = movePhase === 'entered' || movePhase === 'left'
            return withMovePhase([
                createFigureFilterArrayFieldConfig('anchorFigures', {
                    allowAny: true,
                    className: formStyles.figureFilterArray,
                    itemClassName: formStyles.figureFilterArrayItem,
                }),
                createFigureAreaGridFieldConfig('cells', {
                    className: formStyles.figureAreaGridField,
                    previewFigureId: ownerFigureId,
                }),
                ...(showIncludePassive
                    ? [{
                        name: 'includePassive',
                        Component: ManualCheckbox,
                        props: { text: 'пассивный вход' },
                    }]
                    : []),
            ])
        }
        case FigureEventConditionType.hasFigureInArea:
            return withMovePhase([
                createFigureFilterArrayWithMatchModeFieldConfig('figures', {
                    allowAny: true,
                    className: formStyles.figureFilterArray,
                    itemClassName: formStyles.figureFilterArrayItem,
                }),
                createFigureAreaGridFieldConfig('cells', {
                    className: formStyles.figureAreaGridField,
                    previewFigureId: ownerFigureId,
                }),
            ])
        case FigureEventConditionType.hoppedOverFigures:
            return [
                createFigureFilterArrayWithMatchModeFieldConfig('figures', {
                    allowAny: true,
                    className: formStyles.figureFilterArray,
                    itemClassName: formStyles.figureFilterArrayItem,
                }),
            ]
        case FigureEventConditionType.movedBy:
            return [
                createDxDyAreaGridFieldConfig('dx', {
                    className: formStyles.figureAreaGridField,
                    previewFigureId: ownerFigureId,
                }),
            ]
        case FigureEventConditionType.isFigure:
        case FigureEventConditionType.isNotFigure:
            return [
                createFigureFilterArrayFieldConfig('figures', {
                    allowAny: true,
                    className: formStyles.figureFilterArray,
                    itemClassName: formStyles.figureFilterArrayItem,
                }),
            ]
        case FigureEventConditionType.exitedBoard:
            return []
        default:
            return []
    }
}

interface CreateConditionsArrayPropsOptions {
    ownerFigureId?: FigureId
    context: ConditionContext
}

function createConditionsArrayProps({ ownerFigureId, context }: CreateConditionsArrayPropsOptions) {
    const conditionTypeOptions = getConditionTypesForContext(context)

    return {
        className: formStyles.eventConditionsArray,
        itemClassName: formStyles.eventConditionItem,
        itemFormClassName: formStyles.eventConditionItemForm,
        addButtonClassName: formStyles.eventConditionsAddRow,
        addText: '+',
        addAtStart: true,
        itemConfig: (item: FigureEventCondition) => {
            const paramsConfig = getConditionParamsConfig(item.type, ownerFigureId, context, item.params)
            const restrictSubjectRoles = item.type === FigureEventConditionType.hasFigureInArea
            const fields: Form1FieldConfig<FigureEventCondition>[] = [
                createConditionSubjectWithMatchModeFieldConfig({
                    ...(restrictSubjectRoles ? { allowedRoles: ['moved', 'steppedOn'] as const } : {}),
                }) as unknown as Form1FieldConfig<FigureEventCondition>,
                {
                    name: 'negated',
                    Component: ConditionNegatedTile,
                },
                {
                    name: 'type',
                    Component: ConditionTypeTileSelect,
                    props: {
                        options: conditionTypeOptions,
                        optionLabels: figureEventConditionTypeLabels,
                    },
                },
            ]

            if (paramsConfig.length > 0) {
                fields.push({
                    name: 'params',
                    type: ParameterTypes.Form1,
                    props: {
                        className: formStyles.eventParamsForm,
                        config: paramsConfig,
                    },
                })
            }

            return fields
        },
        getItemInitialValue: (): FigureEventCondition => ({
            subject: {
                entries: [{ figureId: FIGURE_SUBJECT_MOVED }],
                matchMode: 'any',
            },
            type: FigureEventConditionType.hasFigureInArea,
            params: getDefaultConditionParamsForType(FigureEventConditionType.hasFigureInArea),
        }),
    }
}

export function createEventConditionsArrayProps(ownerFigureId?: FigureId) {
    return createConditionsArrayProps({ ownerFigureId, context: 'event' })
}

export function createMoveConditionsArrayProps(ownerFigureId?: FigureId) {
    return createConditionsArrayProps({ ownerFigureId, context: 'move' })
}

export { figureEventConditionTypeLabels }
