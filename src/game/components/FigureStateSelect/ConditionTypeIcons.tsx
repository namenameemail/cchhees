import React, { FC } from 'react'
import { FigureEventConditionType } from '../../types/events'

interface ConditionTypeIconProps {
    size: number
}

const BoardOutline: FC = () => (
    <rect x="3" y="3" width="18" height="18" rx="2" fill="none" stroke="#6b7280" strokeWidth="1.5" />
)

export const InBoardAreaConditionIcon: FC<ConditionTypeIconProps> = ({ size }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <BoardOutline />
        <rect x="9" y="9" width="6" height="6" rx="1" fill="#2f6fbe" opacity="0.85" />
    </svg>
)

export const InFigureAreaConditionIcon: FC<ConditionTypeIconProps> = ({ size }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="6" cy="17" r="3.5" fill="#555" />
        <rect x="11" y="4" width="10" height="10" rx="2" fill="none" stroke="#6b7280" strokeWidth="1.5" strokeDasharray="2 2" />
    </svg>
)

export const HasFigureInAreaConditionIcon: FC<ConditionTypeIconProps> = ({ size }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="6" cy="17" r="3" fill="#555" />
        <rect x="10" y="5" width="11" height="11" rx="2" fill="none" stroke="#6b7280" strokeWidth="1.5" strokeDasharray="2 2" />
        <circle cx="15.5" cy="10.5" r="2.5" fill="#2f6fbe" />
    </svg>
)

export const MovedByConditionIcon: FC<ConditionTypeIconProps> = ({ size }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="6" cy="17" r="3" fill="#555" />
        <path
            d="M10 17h8m0 0-2.5-2.5M18 17l-2.5 2.5"
            stroke="#2f6fbe"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
        />
    </svg>
)

export const IsFigureConditionIcon: FC<ConditionTypeIconProps> = ({ size }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="10" cy="12" r="5" fill="#555" />
        <path
            d="M16 8l2 2-6 6-3.5-3.5 2-2L12 12z"
            fill="#2a2"
        />
    </svg>
)

export const IsNotFigureConditionIcon: FC<ConditionTypeIconProps> = ({ size }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="10" cy="12" r="5" fill="#555" />
        <path d="M16 8l-8 8M8 8l8 8" stroke="#d33" strokeWidth="2" strokeLinecap="round" />
    </svg>
)

export const HoppedOverFiguresConditionIcon: FC<ConditionTypeIconProps> = ({ size }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="7" cy="16" r="4" fill="#555" />
        <path
            d="M11 12c3-4 8-4 11 0"
            stroke="#0ff"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
        />
        <circle cx="20" cy="12" r="3" fill="#555" opacity="0.35" />
    </svg>
)

export const ExitedBoardConditionIcon: FC<ConditionTypeIconProps> = ({ size }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <BoardOutline />
        <circle cx="18" cy="12" r="3" fill="#555" />
        <path
            d="M21 12h-4m0 0 1.5-1.5M17 12l1.5 1.5"
            stroke="#b45309"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
        />
    </svg>
)

export const conditionTypeIcons: Record<FigureEventConditionType, FC<{ size: number }>> = {
    [FigureEventConditionType.inBoardArea]: InBoardAreaConditionIcon,
    [FigureEventConditionType.inFigureArea]: InFigureAreaConditionIcon,
    [FigureEventConditionType.hasFigureInArea]: HasFigureInAreaConditionIcon,
    [FigureEventConditionType.movedBy]: MovedByConditionIcon,
    [FigureEventConditionType.isFigure]: IsFigureConditionIcon,
    [FigureEventConditionType.isNotFigure]: IsNotFigureConditionIcon,
    [FigureEventConditionType.hoppedOverFigures]: HoppedOverFiguresConditionIcon,
    [FigureEventConditionType.exitedBoard]: ExitedBoardConditionIcon,
}
