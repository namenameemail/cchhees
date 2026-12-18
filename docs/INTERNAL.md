# cchhees — внутренний README

> Документ для быстрой ориентации в проекте. Не публичный README.

## Что это

**cchhees** — SPA на React 18 + TypeScript + Vite. Конфигурируемая SVG-доска с фигурами, стеками фигур на клетках, move rules, event rules (spawn, displace, set state), undo/redo по slice, IndexedDB-проектами и WebRTC-коллаборацией.

Состояние игры — **React Context** (не Redux). Slice-based модель: `FiguresSlice`, `BoardSlice`, `FigureCatalog` с независимой историей.

## Запуск

```bash
npm install
./run              # signaling + Vite (или npm run dev)
npm run typecheck
npm run typecheck:strict-game   # noImplicitAny для game/events, state, figureStack
npm run test
npm run lint
npm run verify:displacement
npm run build
```

Path aliases: `@/` → `src/` (например `@/game/figureStack`).

## Структура (основное)

```
src/
├── main.tsx, App.tsx
├── channelDebugLog.ts     # фабрика debug-логов для vite-dev-profiler
├── projects/              # IndexedDB, ProjectProvider
├── collab/                # WebRTC, CollabProvider, ops
├── components/            # Form1, FormArray, shared UI
└── game/
    ├── context/           # GameProvider + hooks (animation, collab, slices, move)
    ├── events/            # applyFigureMove, match, execute, steppedOnQueue
    ├── state/             # slices, reconcile, migrate
    ├── figureStack.ts     # API стеков на клетках
    ├── moveRules.ts       # валидация ходов игрока
    ├── moveDebug/         # Move Debug Workbench
    └── components/        # Board, BoardCell, forms...
```

Актуальная диаграмма: [docs/architecture.puml](architecture.puml).

## Модель данных

### Slices (авторитетное состояние)

| Slice | Содержимое |
|-------|------------|
| `FiguresSlice` | `figuresByCoord` (стеки), `tray` |
| `BoardSlice` | `boardParameters`, `styleRules`, `cellParametersByCoord` |
| `FigureCatalog` | определения фигур, states, move/event rules |

`composeGameState()` собирает legacy `GameState` для UI. Контекст экспортирует `figuresSlice` (с overlay при анимации) и `state`.

### Cell (composed view)

```ts
{ figures?: FigurePlacement[], figure?: FigurePlacement /* deprecated mirror */ }
```

Используйте `getCellStack(cell)` из `figureStack.ts` для чтения стека.

### Режимы (Mode)

| Mode | Поведение |
|------|-----------|
| `Game` | выбор клетки + ход по move rules |
| `FiguresArrange` | расстановка фигур |
| `PaintTheBoard` | кисть параметров клетки |

## Движок ходов

```
applyFigureMove → steppedOnQueue → runFigureEvents → match → execute (actions/)
```

Семантика `cause`, `matchMode`, subject условия vs действия — [figure-events-contract.md](figure-events-contract.md) (разделы «Время и причина хода», «Subject: условие vs действие», «Семантика matchMode»).

Move Debug Workbench в DEV воспроизводит pipeline и сравнивает expected/actual board.

## Tooling

- **Vitest** — `src/**/*.test.ts` (figureStack, moveRules, applyFigureMove, compareFigureBoards)
- **ESLint + Prettier** — `npm run lint`, `npm run format`
- **vite-dev-profiler** — каналы debug (`moves`, `events`, `actions`, `collab`, …)

## Зависимости

`bbuutoonnss` ставится с GitHub по тегу (`github:namenameemail/bbuutoonnss#v1.2.2`). Стили: `bbuutoonnss/style.css`.

`vite-dev-profiler` ставится с npm (`^0.1.1`). Плагин сохранения — `profilingSavePlugin()` в `vite.config.ts`.

Для правок библиотек рядом с редактором: `.env.development.local` с `BBUUTOONNSS_SRC=../bbuutoonnss` и `PROFILER_SRC=../vite-dev-profiler` — тогда Vite в dev берёт исходники, сборка и typecheck остаются на установленных пакетах.

Redux удалён из зависимостей — не использовался.
