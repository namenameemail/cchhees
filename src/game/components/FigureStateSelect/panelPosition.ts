import type { CSSProperties } from 'react'

export const PANEL_Z_INDEX = 10000
export const VIEWPORT_PADDING = 4
export const PANEL_ANCHOR_GAP = 4

export type PanelVerticalPlacement = 'above' | 'below'

export function resolvePanelVerticalPlacement(
    anchorRect: DOMRect,
    panelHeight: number,
): PanelVerticalPlacement {
    const spaceBelow = window.innerHeight - anchorRect.bottom - PANEL_ANCHOR_GAP
    const spaceAbove = anchorRect.top - PANEL_ANCHOR_GAP

    return spaceBelow < panelHeight && spaceAbove >= spaceBelow ? 'above' : 'below'
}

export function computeFiguresPanelFixedStyle(
    anchorRect: DOMRect,
    panelWidth: number,
    panelHeight: number,
): { style: CSSProperties; placement: PanelVerticalPlacement } {
    const placement = resolvePanelVerticalPlacement(anchorRect, panelHeight)
    const rawTop = placement === 'above'
        ? anchorRect.top - panelHeight - PANEL_ANCHOR_GAP
        : anchorRect.bottom + PANEL_ANCHOR_GAP

    return {
        placement,
        style: {
            position: 'fixed',
            left: clampPanelLeft(anchorRect.left, panelWidth),
            top: clampPanelTop(rawTop, panelHeight),
            width: panelWidth,
            zIndex: PANEL_Z_INDEX,
        },
    }
}

export function clampPanelLeft(left: number, panelWidth: number): number {
    const maxLeft = window.innerWidth - panelWidth - VIEWPORT_PADDING

    return Math.max(VIEWPORT_PADDING, Math.min(left, maxLeft))
}

export function clampPanelTop(top: number, panelHeight: number): number {
    const maxTop = window.innerHeight - panelHeight - VIEWPORT_PADDING

    return Math.max(VIEWPORT_PADDING, Math.min(top, maxTop))
}

export function computeStatesPanelFixedStyle(
    tileRect: DOMRect,
    previewSize: number,
    stateCount: number,
): CSSProperties {
    const panelWidth = previewSize
    const panelHeight = stateCount * previewSize

    const fitsOnRight = tileRect.right + panelWidth <= window.innerWidth - VIEWPORT_PADDING
    const rawLeft = fitsOnRight
        ? tileRect.right
        : tileRect.left - panelWidth

    return {
        position: 'fixed',
        left: clampPanelLeft(rawLeft, panelWidth),
        top: clampPanelTop(tileRect.top, panelHeight),
        width: previewSize,
        minHeight: tileRect.height,
        zIndex: PANEL_Z_INDEX + 1,
    }
}
