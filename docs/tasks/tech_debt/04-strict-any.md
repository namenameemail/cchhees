# 04. noImplicitAny на src/game и фикстуры тестов

## Проблема

В корневом `tsconfig.json` включён `strict`, но `noImplicitAny: false`. Отдельный `tsconfig.strict-game.json` включает `noImplicitAny` только для `events/`, `state/`, `figureStack.ts` и нескольких хуков контекста.

Остальной `src/game` (фигуры, move rules, UI доски, `figureView`) собирается с дырой. В тестах `boardParameters` часто приводится как `as never`, потому что фикстура не собирает полный `BoardParameters`.

## Почему это долг

Ядро событий уже живёт в более строгом режиме, чем код, который его вызывает. Ошибка типа всплывает в UI или в тесте через `as never`, а не на границе функции. Расширять `strict-game` точечно дальше будет больнее, чем закрыть `src/game` целиком.

## Файлы

- `tsconfig.json`
- `tsconfig.strict-game.json`
- `src/game/testFixtures.ts`
- тесты с `as never`: `evaluate` не в этом списке массово; смотреть `resolveSubject.test.ts`, `resolveActionSubjects.test.ts`, `figureTeams.test.ts`, `figureMoveDebugInfo.test.ts`, `figureFilter.reorder.test.ts`

## Что сделать

1. Расширить include `tsconfig.strict-game.json` на `src/game/**/*.ts` (tsx — следующим шагом, если объём ошибок в компонентах большой; в задаче зафиксировать, дошли ли до tsx).
2. Починить всплывшие implicit any. Не глушить их `any`.
3. В `testFixtures.ts` собрать минимальный валидный `BoardParameters` (или хелпер `testBoardParameters`) и заменить `as never` в тестах движка на него.

Не включать `noImplicitAny` на весь `src/` в этом заходе, если вне `game/` ошибки не про ход и события.

## Готово, когда

- `npm run typecheck:strict-game` проходит на расширенном include.
- В `src/game/events/**/*.test.ts` нет `as never` для `boardParameters`.
- `npm test` зелёный.
