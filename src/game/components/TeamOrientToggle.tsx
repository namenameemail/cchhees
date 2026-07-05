import React, { FC } from 'react'
import cn from 'classnames'
import { ParameterInputComponentProps } from '../../components/Form1'
import { Form1FieldConfig } from '../../components/Form1/types'
import { FigureId } from '../types/figures'
import { useGameContext } from '../context'
import { resolveFigureMoveDirectionFromCatalog } from '../figureView'
import { resolveMoveDirectionAngleDegrees } from '../moveRules'
import { resolveFigureFilterPreviewSize } from '../figureCellFit'
import selectStyles from './FigureStateSelect/FigureStateSelect.module.css'

export const TEAM_ORIENT_TOGGLE_TITLE_ON = 'Направление команды (клик — переключить на координаты доски)'
export const TEAM_ORIENT_TOGGLE_TITLE_OFF = 'Координаты доски (клик — переключить на направление команды)'

export interface TeamOrientToggleProps {
    title?: string
    ownerFigureId?: FigureId
}

export const TeamOrientToggle: FC<ParameterInputComponentProps> = ({ name, value, onChange, props }) => {
    const { ownerFigureId, title } = (props ?? {}) as TeamOrientToggleProps
    const { state: { boardParameters }, figureCatalog, figureTeams } = useGameContext()
    const previewSize = resolveFigureFilterPreviewSize(boardParameters.cellXDistance, boardParameters.cellYDistance)

    const checked = value === true

    const direction = checked && ownerFigureId
        ? resolveFigureMoveDirectionFromCatalog(figureCatalog, ownerFigureId, boardParameters, figureTeams)
        : undefined
    const angle = resolveMoveDirectionAngleDegrees(direction)

    const resolvedTitle = title ?? (checked ? TEAM_ORIENT_TOGGLE_TITLE_ON : TEAM_ORIENT_TOGGLE_TITLE_OFF)

    return (
        <div
            className={cn(selectStyles.previewTile)}
            style={{ width: previewSize, height: previewSize }}
            title={resolvedTitle}
            onClick={() => onChange(name, !checked)}
        >
            <svg width={previewSize * 0.75} height={previewSize * 0.75} viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                {checked ? (
                    <g transform={`rotate(${angle}, 10, 10)`}>
                        <line x1="4" y1="18.5" x2="4" y2="5.5" stroke="black" strokeWidth="1.5" />
                        <polygon points="4,1.5 2,5.5 6,5.5" fill="black" />
                    </g>
                ) : (
                    <>
                        <line x1="2" y1="2" x2="15.5" y2="2" stroke="#d33" strokeWidth="1.5" />
                        <polygon points="18.5,2 14.5,0.5 14.5,3.5" fill="#d33" />
                        <line x1="2" y1="2" x2="2" y2="15.5" stroke="#2a2" strokeWidth="1.5" />
                        <polygon points="2,18.5 0.5,14.5 3.5,14.5" fill="#2a2" />
                    </>
                )}
            </svg>
        </div>
    )
}

export function createTeamOrientFieldConfig<StateType extends Record<string, unknown>>(
    options?: { title?: string; ownerFigureId?: FigureId },
): Form1FieldConfig<StateType> {
    return {
        name: 'orientToTeamDirection' as keyof StateType & string,
        Component: TeamOrientToggle,
        props: {
            title: options?.title,
            ownerFigureId: options?.ownerFigureId,
        },
    }
}
