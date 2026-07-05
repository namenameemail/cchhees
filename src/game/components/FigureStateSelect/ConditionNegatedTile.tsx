import React, { FC, useCallback } from 'react'
import cn from 'classnames'
import { ParameterInputComponentProps } from '../../../components/Form1'
import { useGameContext } from '../../context'
import { resolveFigureFilterPreviewSize } from '../../figureCellFit'
import styles from './ConditionNegatedTile.module.css'

export const ConditionNegatedTile: FC<ParameterInputComponentProps> = ({ name, value, onChange }) => {
    const { state: { boardParameters } } = useGameContext()
    const previewSize = resolveFigureFilterPreviewSize(boardParameters.cellXDistance, boardParameters.cellYDistance)
    const negated = value === true

    const handleToggle = useCallback(() => {
        onChange(name, !negated)
    }, [name, negated, onChange])

    return (
        <div
            className={cn(styles.root, negated && styles.rootActive)}
            style={{ '--negated-size': `${previewSize}px` } as React.CSSProperties}
        >
            <button
                type="button"
                className={cn(styles.btn, negated && styles.btnActive)}
                title="Инвертировать условие (НЕ)"
                onClick={handleToggle}
            >
                !
            </button>
        </div>
    )
}
