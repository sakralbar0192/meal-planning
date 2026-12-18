# Backlog срезов

Упорядоченный список. Оркестратор берёт первый со статусом `todo` после текущего / после ship.

Статусы: `todo` · `in_progress` · `shipped` · `merged` · `skipped`

| id  | slug                     | status      | notes                                                                                    |
| --- | ------------------------ | ----------- | ---------------------------------------------------------------------------------------- |
| t1  | meal-plan-add-panel      | merged      | 5a · MealPlanAddPanel влит в эпик                                                        |
| t1r | meal-plan-slot-entry-row | in_progress | 5b · dedupe entry-row в MealPlanSlotEntries; ветка `feature/t1-meal-plan-slot-entry-row` |

Добавляйте следующие строки по мере планирования эпика, например:

```md
| t2 | example-slug | todo | Кратко цель среза |
```
