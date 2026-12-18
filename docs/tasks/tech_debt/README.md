# Техдолг

## Задачи

| # | Задача | Зачем первой |
|---|--------|----------------|
| 01 | [matchMode: UI, контракт, runtime](01-matchmode-contract.md) | Редактор обещает поведение, которого движок не делает |
| 02 | [Инварианты времени и очереди](02-event-time-invariants.md) | Порядок displace уже ломал ожидания, инвариант не закреплён тестом |
| 03 | [Разнести Game context](03-split-game-context.md) | Один файл на ~980 строк мешает менять ходы и persist отдельно |
| 04 | [noImplicitAny на src/game](04-strict-any.md) | Дыры в типах снаружи ядра и `as never` в тестах |
| 05 | [Контур запуска](05-onboarding-contour.md) | Нет README и CI |
