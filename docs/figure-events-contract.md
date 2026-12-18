# Контракт событий, ходов, условий и действий

> Источник правды для типов условий, субъектов и операндов. При изменении контракта сначала правим этот файл, затем код (`conditionContexts.ts`, `events.ts`, `evaluate.ts`, `geometry.ts`, `migrateEventRules.ts`, `displaceFigure.ts`, UI).

## Глоссарий

### Субъекты

| Сокращение | id | Описание |
|------------|-----|----------|
| сф | `$moved` | Сдвинутая фигура (ходящая); координата = `from` хода |
| нф | `$steppedOn` | Фигура, на которую наступили |
| перепрыг | `$hoppedOver` | Перепрыгнутая фигура |
| ф | фильтр | Фигура под фильтром Ф2 (конкретный тип/состояние или `*`) |
| рядом | `subject.nearby` | Только действия: boolean + `cells[]`; цели = фигуры в областях вокруг якорей из `entries` |

### Операнды

| Сокращение | Описание |
|------------|----------|
| О | Область доски (произвольный набор клеток, абсолютные координаты) |
| О Ф2 | Область фигуры (смещения относительно якоря + опционально фильтр якоря) |
| XY | Клетка доски |
| XY[] | Список клеток |
| DX,DY | Смещение хода |
| Ф2 | Фильтр одной фигуры |
| Ф2[] | Список фильтров (режим any/all) |
| С | Индекс состояния |

### Контекст условий

| Значение | Описание |
|----------|----------|
| `event` | Только правила событий фигур |
| `move` | Только условия вариантов хода (`FigureMoveVariant.conditions`) |
| `both` | Оба контекста |

### Момент вычисления (`movePhase`)

Применим только к `inBoardArea`, `inFigureArea`, `hasFigureInArea`. Поле `movePhase?: 'before' | 'after' | 'entered' | 'left'`, default `after`.

| Значение | Семантика |
|----------|-----------|
| `before` | состояние ДО хода (сф → `from`; прочие субъекты → снэпшот доски до хода, если доступен) |
| `after` | состояние ПОСЛЕ хода / текущее (сф → `to`; прочие субъекты → текущая доска) |
| `entered` | true(after) И false(before) — «только что оказалась внутри» |
| `left` | false(after) И true(before) — «только что покинула» |

Вычисляется движком до выполнения действий события (снапшот "до" фиксируется на старте обработки хода). Ограничение: внутри правил `steppedOnBy` снэпшот доски "до" не прокидывается движком (`evaluateSteppedOnRule`), поэтому там `before`/`entered`/`left` фактически деградируют до `after`.

Для сценария «фигуру сместили» используйте не условие, а событие `onMove` с `params.cause: 'displacement'` (или `'any'`) — оно надёжно срабатывает при **каждом** смещении фигуры действием `displaceFigure`, независимо от того, приземлилась ли она на пустую клетку или на занятую (в занятом случае цепочка продолжается через `steppedOnBy`-правило занимавшей клетку фигуры). Внутри такого срабатывания `$moved` — это именно смещённая фигура (с корректными `from`/`to` этого конкретного смещения, не корневого ручного хода), `$steppedOn` — фигура, на которую она попала, если приземлилась на занятую клетку (иначе роль просто не резолвит инстансов). `movedBy` и геометрия `before`/`entered`/`left` для `$moved` в этом случае корректно отражают дельту/позиции именно этого смещения.

---

## События

Формат: `<id> | <подпись> | <контекстные поля>`

| id | Подпись | Контекстные поля |
|----|---------|------------------|
| `onMove` | ход фигуры | `cause(manual\|displacement)`, `movedFigure`, `from`, `to`, `eatedFigures[]?`, `hoppedFigures[]?` |
| `steppedOnBy` | на фигуру наступили | `cause`, `stackPosition`, `stackIndex`, stepped-on target |
| `leaveBoard` | выход с доски | — |

`onMove` с `cause: 'displacement'` срабатывает для **каждой** фигуры, смещённой действием `displaceFigure` (в т.ч. рекурсивно — смещение может само попасть в зону другого/того же правила и вызвать следующее смещение). Это единственный обработчик для сценария «фигуру сместили» — отдельного типа события для этого не заведено. Фильтр `params.cause` на правиле — см. [Время и причина хода](#время-и-причина-хода).

---

## Контекст ходов

Условия задаются на вариантах [`FigureMoveVariant`](../src/game/types/figures.ts): `empty`, `capture`, `jumpOver`.

Оценка: [`evaluateMoveVariantConditions`](../src/game/moveRules/evaluateMoveConditions.ts) → общий движок условий.

---

## Время и причина хода

Тип `StepCause`: `'any' | 'manual' | 'displacement'`. В runtime ход описывается полем `stepCause` (контекст `onMove`) или `cause` (событие `steppedOnBy`).

### Тики, волны и транзакция

| Термин | Описание |
|--------|----------|
| **Тик** | Один вызов `runFigureEvents` с одним `actorPlacement` (`from`/`to` этого actor) |
| **Волна действия** | Одно применение действия по нескольким instances (например `displaceFigure` в одном `reduce`) |
| **Транзакция** | Ручной ход игрока + обработка очереди (`displaced`, `steppedOn`, …) до опустошения |

Условия оцениваются **на каждом тике** до выполнения действий этого тика. Волна `displaceFigure` по N фигурам **не** даёт один тик с N actors — после волны в очередь попадают N отдельных `displaced`, каждый порождает свой `onMove(displacement)`.

Pipeline одного тика (`runFigureEvents`):

1. Фильтр `rule.params.cause` (`evaluateOnMoveRule` / `evaluateSteppedOnRule`)
2. Оценка `conditions` (subject условия)
3. `applyGameActions` (subject действия)
4. Пополнение очереди → следующие тики

### Фильтр `params.cause` на правиле

Поле на **типе правила** (`onMove` / `steppedOnBy`), не на отдельном условии. Реализация: `matchesStepCause` в `evaluate.ts`.

| Значение в правиле | Default | Срабатывает когда `stepCause` / `event.cause` |
|--------------------|---------|-----------------------------------------------|
| `any` | да (миграция) | `manual` **или** `displacement` |
| `manual` | — | только ручной ход игрока |
| `displacement` | — | только смещение из движка событий |

Логика: `resolvedCause === 'any' || resolvedCause === resolvedStepCause` (если в правиле `cause` не задан — считается `any`; если в runtime `stepCause` не задан — считается `manual`).

### Откуда берётся runtime `stepCause` / `cause`

| Событие | Значение | Источник |
|---------|----------|----------|
| `onMove` после хода игрока | `manual` | `applyFigureMove` → `runFigureEvents` |
| `onMove` после `displaceFigure` | `displacement` | `processDisplacedEvent` из очереди `kind: displaced` |
| `steppedOnBy` после захвата/наступания игроком | `manual` | очередь в `applyFigureMove` при `targetAtTo` |
| `steppedOnBy` при приземлении displace на занятую клетку | `displacement` | `enqueueSteppedOnForOccupiedLanding` |
| `steppedOnBy` при `spawnFigure` на занятую клетку | `displacement` | `processPlaceItem` |

### Практические оговорки

- Правило `onMove` с `cause: 'any'` срабатывает и на ручной ход ладьи, и на каждый каскадный `onMove(displacement)` короля/ладьи после `displaceFigure`.
- Правило `cause: 'manual'` **не** сработает на смещениях из `displaceFigure`; для реакции на смещение — `cause: 'displacement'` или `'any'`.
- Сценарий «фигуру сместили» — `onMove` + `cause: 'displacement'` (см. также абзац про `$moved` в глоссарии `movePhase`).

---

## Subject: условие vs действие

Оба используют одну структуру `FigureEventConditionSubject` (`entries`, `matchMode`, опционально `nearby` на действии), но резолвятся в разных фазах пайплайна.

| | **Subject условия** | **Subject действия** |
|---|---------------------|----------------------|
| **Когда** | До действий: `evaluateOnMoveRule` / `evaluateSteppedOnRule` | При `applyGameAction` → `resolveActionSubjects` |
| **Зачем** | К каким instances применяется предикат условия | К кому применяется эффект (displace, setState, …) |
| **Резолв** | `resolveSubjectInstances(condition.subject, ctx)` | то же + `satisfiesMatchMode` + опционально `nearby` |
| **Default entries** | пустой → canonicalize `$moved` | владелец правила (`onMove`) или `$steppedOn` (`steppedOnBy`) — `resolveActionSubject` |
| **Порядок entries** | порядок instances (dedup по `instanceId`) | тот же; важен для `displaceFigure` по нескольким целям |
| **`nearby`** | не используется | фигуры в стеках клеток вокруг каждого якоря |
| **`matchMode`** | см. [Семантика matchMode](#семантика-matchmode) (матрица A) | см. матрица C (gate перед действием) |

### Типичная путаница

Пример: правило `onMove` с условием `movedBy` + subject `[ChessRookWhite, ChessKingWhite, ChessKnightWhite]` + `matchMode: all` (`&`) и действием `displaceFigure` с тем же subject и `&`.

- **Условие:** `movedBy` проверяет только **текущего actor** тика: входит ли он в union(subject) и совпала ли его Δ. `subject.matchMode: all` **не** означает «все трое сдвинулись» (см. [ограничения](#известные-ограничения-текущий-runtime)). При ходе только ладьи условие может пройти, если ладья в subject и Δ совпала.
- **Действие:** `matchMode: all` означает «**каждый** entry subject резолвится на доске в момент действия»; затем `displaceFigure` применяется ко всем instances (порядок entries). Это «все якоря найдены», а не «все уже ходили с этой Δ».

---

## Семантика matchMode

В UI: `or` = `any`, `&` = `all`. Default — `any`.

В одном условии могут быть **два независимых** поля `matchMode`:

- **`subject.matchMode`** — квантор по instances, полученным из subject условия
- **`params.matchMode`** — квантор по операнду внутри условия (`params.figures` в `hasFigureInArea` / `hoppedOverFigures`)

### A. `subject.matchMode` (на условии)

| Тип условия | `any` | `all` | Примечание |
|-------------|-------|-------|------------|
| `inBoardArea` | хотя бы один subject-instance в области (`movePhase`) | каждый subject-instance в области | `evaluateQuantified` по instances |
| `inFigureArea` | то же для `before`/`after` | то же | для `entered`/`left` — отдельные match-контексты per anchor |
| `isFigure` / `isNotFigure` | хотя бы один instance матчит `params.figures` | каждый instance матчит | для `isNotFigure` квантор инвертирован |
| `hasFigureInArea` | хотя бы один instance: в его области выполнено условие по фигурам | каждый instance: условие выполнено | **не путать** с `params.matchMode` (матрица B) |
| `movedBy` | — | — | **`subject.matchMode` игнорируется**; actor ∈ union(subject) и Δ совпала |
| `hoppedOverFigures` | actor ∈ subject; далее `params.matchMode` | то же | `subject.matchMode` не используется |
| `exitedBoard` | — | — | subject в runtime пока не проверяется |

### B. `params.matchMode` (операнд условия)

| Тип | `any` | `all` |
|-----|-------|-------|
| `hoppedOverFigures` | хотя бы одна фигура из `hoppedFigures` матчит `params.figures` | каждая перепрыгнутая матчит фильтр |
| `hasFigureInArea` | хотя бы один entry из `params.figures` представлен в области субъекта | каждый entry из `params.figures` представлен в области |

### C. `subject.matchMode` (на действии)

Gate в `satisfiesMatchMode` перед применением эффекта:

| | `any` | `all` |
|---|-------|-------|
| Перед действием | `resolveSubjectInstances(subject).length > 0` | **каждый** `entry` отдельно резолвится (`entries: [entry]`) |
| После gate | все instances (порядок entries) получают действие | то же |
| **Не означает** | «все уже сходили с этой Δ» | «все якоря существуют на доске в момент действия» |

### Известные ограничения (текущий runtime)

- `movedBy` + `subject.matchMode: all` — UI показывает `&`, но семантика «все entries сдвинулись на Δ» **не реализована**; менять поведение — отдельная задача на код.
- Batch-displace (N instances в одном `reduce`) ≠ один `onMove` с N actors; условия с `movedBy` оцениваются per tick с одним actor.

---

## Условия

Формат: `<id> | <подпись> | <контекст> | <субъект> | <операнды> | <момент>`

| id | Подпись | Контекст | Субъект | Операнды | Момент |
|----|---------|----------|---------|----------|--------|
| `inBoardArea` | находится в области доски | both | сф, нф, ф | О | `movePhase` (before/after/entered/left) |
| `inFigureArea` | находится в области фигуры | both | сф, нф, ф | О Ф2 | `movePhase` (before/after/entered/left) |
| `hasFigureInArea` | имеет фигуру в области | both | сф, нф, ф | О (относительно субъекта) + Ф2[] (любой/все) | `movePhase` (before/after/entered/left) |
| `movedBy` | сдвинулась на | both | сф | DX,DY | — |
| `isFigure` | является | both | сф, нф, ф | Ф2[] | — |
| `isNotFigure` | не является | both | сф, нф, ф | Ф2[] | — |
| `hoppedOverFigures` | перепрыгнула фигуры | both | сф | Ф2[] (любой/все) | — |
| `exitedBoard` | вышла за границу доски | both | сф | — | — |

Поле `negated?: boolean` на любом условии инвертирует результат: условие проходит, если **без** negated не дало ни одного match-контекста. В UI — «!» между subject и type.

Условия `landedOnCell`, `leftCell`, `landedInBoardArea`, `landedInFigureArea`, `figureEnteredArea`, `landedOnFigure`, `steppedOnByFigure`, `onCells`, `aboveFigures`, `belowFigures` удалены как отдельные типы — их сценарии покрываются `inBoardArea`/`inFigureArea`/`hasFigureInArea` с нужным `movePhase` (стековые `aboveFigures`/`belowFigures` убраны без замены). См. [Миграция удалённых типов](#миграция-удалённых-типов).

#### UX выбора `inBoardArea`'s `cells`

Область — произвольный набор клеток (`cells: {x,y}[]`, абсолютные 1-based координаты), редактируется двумя независимыми способами:
- **Прямоугольник-хендлер в форме условия** (`BoardAreaRectPicker`) — мини-превью всей доски с 4 угловыми хендлерами; при перетаскивании любого хендлера `cells` **полностью заменяется** прямоугольником по текущим вершинам (старый непрямоугольный выбор теряется).
- **Оверлей прямо на игровой доске** («Выбрать на доске») — клик по клетке добавляет/убирает её; протаскивание прямоугольной области инвертирует состояние каждой клетки внутри (клик — вырожденный случай протаскивания в одну клетку).

Оба способа редактируют канонический (неповёрнутый) набор клеток; поворот под `moveDirection` применяется только в момент вычисления условия (см. `orientToTeamDirection` выше).

#### `orientToTeamDirection` (галочка в UI)

Поле `orientToTeamDirection?: boolean` в params условий/действий с координатами и в `subject.nearby`.

- **false / отсутствует** — абсолютные координаты доски (XY 1-based) или смещения по оси доски (dx/dy, cells как offset в координатах доски).
- **true** — канонические смещения (вперёд = `{ x: 0, y: 1 }`), повёрнутые по `moveDirection` команды **якоря ориентации**, затем применённые как offset от позиции субъекта/якоря.

Якорь ориентации: figureId субъекта условия, якорной фигуры области, ходящей фигуры (`movedBy`), целевого субъекта действия; fallback — `ownerFigureId` правила.

**Исключение — `inBoardArea`**: `cells` там — не смещения, а абсолютные координаты клеток доски (операнд О), поэтому `orientToTeamDirection: true` не привязывает клетки к позиции фигуры — вместо этого каждая клетка поворачивается в координатах доски (n×m) под `moveDirection` команды субъекта, независимо от текущей/предыдущей позиции фигуры:

| `moveDirection` | `(x, y)` → абсолютные координаты доски |
|---|---|
| `up` (как при выключенной галочке) | `(x, y)` |
| `down` | `(n+1-x, m+1-y)` |
| `left` | `(y, m+1-x)` |
| `right` | `(n+1-y, x)` |

где `n`/`m` — размеры доски (`BoardParameters`).

Миграция: для `hasFigureInArea` без поля в сохранённых данных default `true` (совместимость с move-вариантами).

#### Семантика subject

- Поле `subject` фильтрует **экземпляры**, к которым относится условие (роли сф/нф/перепрыг или конкретный фильтр Ф2).
- **`movedBy`**, **`hoppedOverFigures`**: subject применяется к **ходящей** фигуре (`actorPlacement`); сдвиг или список перепрыгнутых проверяются только если hopper/mover входит в subject.
- **`exitedBoard`**: subject в runtime пока не проверяется (placeholder для правил `leaveBoard`).

Подробнее: различие subject условия и действия, `matchMode` — см. [Subject: условие vs действие](#subject-условие-vs-действие) и [Семантика matchMode](#семантика-matchmode).

#### Семантика `hoppedFigures`

Список `hoppedFigures` в контексте `onMove` заполняется **единым правилом**, независимо от варианта `jumpOver` в move rules:

- Путь — промежуточные клетки min-unit луча `from → to`: `g = gcd(|Δi|, |Δj|)`, unit-шаг `(Δi/g, Δj/g)`, клетки `from + unit * step` для `step = 1 .. g-1`.
- На каждой промежуточной клетке учитываются **все фигуры стека**; клетки `from` и `to` не входят в путь.
- Собственный `instanceId` актора (`actorPlacement`) исключается.
- Одинаково для `stepCause: 'manual'` (ручной ход) и `'displacement'` (`displaceFigure`).
- Вариант хода **`jumpOver`** влияет только на **допустимость** хода (`isFigureMoveAllowed`); на состав `hoppedFigures` для событий не влияет.

Субъект **`$hoppedOver`** в действиях резолвится из этого же списка (позиции на доске до хода).

#### Семантика `hasFigureInArea`

- Область (`cells`) — смещения относительно позиции субъекта, взятой в фазе `movePhase` (для сф — честно `from`/`to` в зависимости от фазы; ранее было расхождение — субъект сф всегда неявно брал позицию до хода независимо от намерения, теперь это явно управляется `movePhase`).
- При `orientToTeamDirection: true` — каноническая система + поворот по команде субъекта (см. выше).
- На каждой клетке области (в выбранной фазе) проверяется **весь стек**; субъект (свой `instanceId`) не учитывается.
- **`params.matchMode`** (не `subject.matchMode`): `any` — хотя бы один entry из `params.figures` представлен в области; `all` — каждый entry из `params.figures` представлен. См. [матрицу B](#b-paramsmatchmode-операнд-условия).
- Субъект может быть нф (`$steppedOn`) — например, чтобы проверить «есть ли в моей клетке после хода фигура заданного типа» (частично покрывает бывший сценарий `steppedOnByFigure`, см. миграцию ниже).

#### Миграция удалённых типов

| Старый тип | Новый эквивалент |
|---|---|
| `landedOnCell(x,y)` | `inBoardArea{cells:[{x,y}], movePhase:'after'}` |
| `leftCell(x,y)` | `inBoardArea{cells:[{x,y}], movePhase:'left'}` |
| `landedInBoardArea{x1,y1,x2,y2}` | `inBoardArea{cells: <прямоугольник x1..x2,y1..y2 развёрнутый в клетки>, movePhase:'after'}` |
| `landedInFigureArea` / `figureEnteredArea` | `inFigureArea{..., movePhase:'entered'}` |
| `landedOnFigure{figures,matchMode,stackTarget,stackIndex}` | `hasFigureInArea{cells:[{0,0}], figures, matchMode, movePhase:'after'}` (теряет `stackTarget`/`stackIndex`) |
| `steppedOnByFigure{stepperFigures,matchMode}` (subject нф) | `hasFigureInArea{cells:[{0,0}], figures:stepperFigures, matchMode, movePhase:'after'}`, subject остаётся нф |
| `onCells{cells[]}` (любое число клеток) | `inBoardArea{cells, movePhase:'after'}` — теперь полный эквивалент, включая ≥2 клеток |
| `aboveFigures` / `belowFigures` | нет эквивалента — условие отбрасывается при загрузке старого проекта (см. debug-log) |

Сохранённые проекты со старой формой `inBoardArea{x1,y1,x2,y2}` (до перехода на `cells`) само-мигрируют в `cells` при нормализации (`figureView.ts`, по форме данных — `x1` без `cells`).

Миграция выполняется автоматически при загрузке старых сохранённых правил (`migrateEventRules.ts`, `normalizeMoveVariant`).

---

## Действия

Субъект действия — поле `subject` (по умолчанию: владелец правила для `onMove`, `$steppedOn` для `steppedOnBy`).

Поля `subject`:

- `entries` — якоря (сф, нф, перепрыг, ф)
- `matchMode` — `any` / `all` для якорей; см. [матрицу C](#c-subjectmatchmode-на-действии)
- `nearby` — `{ enabled, cells, orientToTeamDirection? }` (опционально): при `enabled` действие применяется ко **всем фигурам в стеках** клеток области вокруг каждого якоря

| id | Подпись | Субъект | Операнды |
|----|---------|---------|----------|
| `setSelfState` | сменить состояние субъекта | subject (по умолч. владелец) | С |
| `setOtherState` | сменить состояние субъекта | subject | С |
| `displaceFigure` | переместить субъекта на | subject (по умолч. владелец) | DX,DY |
| `moveToCell` | переместить на | subject | XY |
| `moveToTray` | убрать субъекта в трей | subject (по умолч. владелец) | — |
| `spawnFigure` | создать фигуру | — | Ф2, XY, С |
