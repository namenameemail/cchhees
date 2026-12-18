export const PREVIEW_TILE_SELECT_COLUMNS = 5
export const PREVIEW_TILE_SELECT_GRID_GAP = 0
export const PREVIEW_TILE_SELECT_PANEL_PADDING = 0

export function computePreviewTilePanelWidth(
    previewSize: number,
    columns: number,
    gap = PREVIEW_TILE_SELECT_GRID_GAP,
    padding = PREVIEW_TILE_SELECT_PANEL_PADDING,
): number {
    return columns * previewSize + Math.max(0, columns - 1) * gap + padding * 2
}
