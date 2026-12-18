# 01. Свести UI, контракт и runtime для matchMode

## Проблема

В редакторе subject условия можно переключить в `&` (`matchMode: all`). Для части типов условий движок это поле не читает.

`movedBy` проверяет только текущего actor тика: он входит в union(subject) и его Δ совпала. `subject.matchMode` игнорируется. То же для `hoppedOverFigures` (квантор живёт в `params.matchMode`) и `exitedBoard` (subject в runtime не проверяется).

Пример: условие `movedBy` с subject `[ладья, король, конь]` и `&` срабатывает, когда сдвинулась только ладья. Пользователь читает `&` как «все трое».

На действии `displaceFigure` семантика другая и реализована: `all` значит «каждый entry резолвится», затем эффект применяется ко всем instances. Это описано в контракте, в UI обе плитки выглядят одинаково.

## Почему это долг

Фича доезжает до редактора раньше, чем до спецификации. Контракт уже фиксирует gap, код и UI — нет. Каждый новый тип условия рискует получить свой тихий смысл `&`.

## Файлы

- `src/game/events/conditions/evaluate.ts` — ветки `movedBy`, `hoppedOverFigures`, `exitedBoard`, `evaluateQuantified`
- `src/game/components/FigureStateSelect/ConditionSubjectField.tsx` — плитка `or` / `&` в триггере и панели
- `docs/figure-events-contract.md` — матрицы A и «Известные ограничения»
- тесты: `src/game/events/conditions/evaluate.test.ts`

## Что сделать

Выбрать один вариант и довести его до конца. Не оставлять третий смысл только в доке.

1. Реализовать для `movedBy` явную семантику `subject.matchMode` и покрыть тестом. Либо
2. Не показывать переключатель `&` на типах, где runtime его не использует (`movedBy`, `hoppedOverFigures`, `exitedBoard`). Подсказка в UI должна совпадать с матрицей контракта.

Отдельно не смешивать `subject.matchMode` и `params.matchMode` у `hasFigureInArea` и `hoppedOverFigures`.

## Готово, когда

- Для каждого типа условия в таблице контракта есть либо тест на `any` и `all`, либо UI не предлагает `all`.
- Сценарий «только ладья сдвинулась, в subject три фигуры и `&`» даёт результат, который прямо назван в контракте.
- Поведение `displaceFigure` + `all` не меняется этой задачей.
