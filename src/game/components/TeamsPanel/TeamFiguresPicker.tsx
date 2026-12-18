import React, { FC, useMemo } from 'react'
import { useGameContext } from '../../context'
import { FigureId } from '../../types/figures'
import { resolveStripCellPixelSize } from '../../figureCellFit'
import { FigureSVG } from '../FigureSVG'
import { PreviewTileSelect, PreviewTileSelectOption } from '../FigureStateSelect/PreviewTileSelect'
import styles from './TeamFiguresPicker.module.css'

const FIGURES_PER_ROW = 5

export interface TeamFiguresPickerProps {
    selectedFigureIds: FigureId[]
    onChange: (figureIds: FigureId[]) => void
}

export const TeamFiguresPicker: FC<TeamFiguresPickerProps> = ({
    selectedFigureIds,
    onChange,
}) => {
    const { state } = useGameContext()
    const { figureCatalog, boardParameters: { cellXDistance, cellYDistance } } = state

    const previewSize = useMemo(
        () => resolveStripCellPixelSize(cellXDistance, cellYDistance).width,
        [cellXDistance, cellYDistance],
    )

    const options = useMemo((): PreviewTileSelectOption<FigureId>[] => (
        figureCatalog.map(entry => ({
            id: entry.id,
            title: entry.id,
            render: size => (
                <FigureSVG
                    figureId={entry.id}
                    stateIndex={0}
                    width={size}
                    height={size}
                />
            ),
        }))
    ), [figureCatalog])

    return (
        <PreviewTileSelect
            mode="multiple"
            className={styles.root}
            columns={FIGURES_PER_ROW}
            previewSize={previewSize}
            options={options}
            value={selectedFigureIds}
            onChange={onChange}
            closeOnSelect={false}
        />
    )
}
