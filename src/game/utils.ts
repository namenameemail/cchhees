import { createInitialFiguresSliceFromState } from './state/slices'
import { historyInit } from './context/history'
import { GameContextValue } from './context/types'
import { Cell, CellShape } from './types/cells'
import { BoardBackgroundImageFit } from './types/boardParameters'
import { getDefaultSvgCellParams } from './cellSvgSize'
import { createDefaultFigureCatalog } from './figureView'
import { DEFAULT_BOARD_MARKS } from './boardMarks'
import { GameState } from './types/gameState'
import { Mode } from './types'

export const getInitialCell = (): Cell => {
    return {
        parameters: {},
        figure: undefined,
    }
}

export const getCells = (width: number, height: number, cells?: Cell[]) => {
    const length = (+width) * (+height)
    if (cells) {
        if (cells.length > length) {
            return cells.slice(0, length)
        } else {
            return [...cells, ...(new Array(length - cells.length)).fill({}).map(getInitialCell)]
        }
    } else {
        return (new Array(length)).fill({}).map(getInitialCell)
    }
}

const defaultWidth = 10
const defaultHeight = 3
export const initialGameState: GameState = {

    cells: getCells(defaultWidth, defaultHeight),
    tray: [],

    boardParameters: {
        n: defaultWidth,
        m: defaultHeight,
        cellWidth: 20,
        cellHeight: 20,
        cellXDistance: 50,
        cellYDistance: 50,
        swapOnEat: false,
        background: 'white',
        backgroundAssetId: null,
        backgroundImageFit: BoardBackgroundImageFit.tile,
        borderRadius: 0,
        borderWidth: 0,
        borderColor: 'black',
        boardMarks: DEFAULT_BOARD_MARKS,
        axisNumberings: [],
        figureAnimation: {
            moveDurationMs: 250,
            fadeDurationMs: 200,
        },
    },

    styleRules: [],
    figureCatalog: createDefaultFigureCatalog(),
}

const mockFn = () => {
}
export const defaultGameContextValue: GameContextValue = {
    mode: Mode.Game,
    state: initialGameState,
    figuresSlice: createInitialFiguresSliceFromState(initialGameState),
    figuresHistory: historyInit(),
    boardHistory: historyInit(),
    figureCatalog: initialGameState.figureCatalog,
    figureTeams: [],
    catalogHistory: historyInit(),
    cellParametersBrushState: {
        paramsByShape: {
            [CellShape.img]: getDefaultSvgCellParams(),
            [CellShape.rect]: {},
            [CellShape.circle]: {},
        }
    },
    setCellParametersBrushState: mockFn,
    connectionParamsBrushState: {},
    setConnectionParamsBrushState: mockFn,
    undoFigures: mockFn,
    redoFigures: mockFn,
    undoBoard: mockFn,
    redoBoard: mockFn,
    setBoardParameters: mockFn,
    boardParametersFormKey: 0,
    setStyleRules: mockFn,

    setMode: mockFn,
    setActiveFigure: mockFn,
    getFigureStateIndex: () => 0,
    setFigureStateIndex: mockFn,
    isFigureArrangeEnabled: () => false,
    toggleFigureArrange: mockFn,
    isFreeMoveEnabled: false,
    toggleFreeMove: mockFn,
    setActiveCell: mockFn,
    setPreviewCellStyleRuleIndex: mockFn,
    setPreviewBoardAreaCells: mockFn,
    moveActiveCellFigureTo: mockFn,
    setCellFigure: mockFn,
    setCellParameters: mockFn,
    toTray: mockFn,
    setTray: mockFn,
    setCells: mockFn,
    setFigureStateViewParams: mockFn,
    setFigureStateMoveRules: mockFn,
    addFigureState: mockFn,
    removeFigureState: mockFn,
    setFigureTeam: mockFn,
    setFigureTeams: mockFn,
    setTeamMembers: mockFn,
    setFigureMoveDirection: mockFn,
    setBoardEventRules: mockFn,
    addFigure: mockFn,
    removeFigure: mockFn,
    restoreDefaultFigures: mockFn,
    clearAssetReferences: mockFn,
    applyRemotePersistData: mockFn,
    applyRemoteOps: () => initialGameState,
    isFigureAnimating: false,
    figureBoardAnimations: {
        overlayItems: [],
        hiddenInstanceIds: new Set(),
    },
    moveRecActive: false,
    moveRecMoveCount: 0,
    toggleMoveRec: mockFn,
    saveMoveRec: async () => ({ ok: false, error: 'not available' }),
}
