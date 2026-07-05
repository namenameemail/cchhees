import React, { FC, useCallback } from 'react'
import { ParameterInputComponentProps } from '../../../components/Form1'
import { Form1FieldConfig } from '../../../components/Form1/types'
import { FigureEventAreaCell } from '../../types/events'
import { BoardAreaCellsGrid } from './BoardAreaCellsGrid'

export interface BoardAreaCellsGridFieldProps {
    className?: string
}

export const BoardAreaCellsGridField: FC<ParameterInputComponentProps> = ({ props, formState, onFieldsChange }) => {
    const { className } = props as BoardAreaCellsGridFieldProps
    const cells = (formState?.cells ?? []) as FigureEventAreaCell[]

    const handleChange = useCallback((nextCells: FigureEventAreaCell[]) => {
        onFieldsChange?.({ cells: nextCells })
    }, [onFieldsChange])

    return (
        <div className={className}>
            <BoardAreaCellsGrid cells={cells} onChange={handleChange} />
        </div>
    )
}

export function createBoardAreaCellsGridFieldConfig<StateType extends Record<string, unknown>>(
    name: keyof StateType & string,
    options: BoardAreaCellsGridFieldProps = {},
): Form1FieldConfig<StateType> {
    return {
        name,
        Component: BoardAreaCellsGridField,
        props: options,
    }
}
