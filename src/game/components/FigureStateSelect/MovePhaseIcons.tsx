import React, { FC } from 'react'

interface MovePhaseIconProps {
    size: number
}

const AreaRect: FC = () => (
    <rect x="10" y="4" width="11" height="16" rx="2" fill="none" stroke="#6b7280" strokeWidth="1.5" strokeDasharray="2 2" />
)

export const MovePhaseBeforeIcon: FC<MovePhaseIconProps> = ({ size }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <AreaRect />
        <circle cx="4" cy="12" r="3" fill="#555" />
    </svg>
)

export const MovePhaseAfterIcon: FC<MovePhaseIconProps> = ({ size }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <AreaRect />
        <circle cx="15.5" cy="12" r="3" fill="#555" />
    </svg>
)

export const MovePhaseEnteredIcon: FC<MovePhaseIconProps> = ({ size }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <AreaRect />
        <circle cx="15.5" cy="12" r="3" fill="#555" />
        <path d="M1 12h6" stroke="#2f6fbe" strokeWidth="1.75" strokeLinecap="round" />
        <path d="M4.5 9.5 7 12 4.5 14.5" stroke="#2f6fbe" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
)

export const MovePhaseLeftIcon: FC<MovePhaseIconProps> = ({ size }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <AreaRect />
        <circle cx="4" cy="12" r="3" fill="#555" />
        <path d="M9 12H3" stroke="#b45309" strokeWidth="1.75" strokeLinecap="round" />
        <path d="M5.5 9.5 3 12 5.5 14.5" stroke="#b45309" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
)
