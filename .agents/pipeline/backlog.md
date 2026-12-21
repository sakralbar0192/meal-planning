# Backlog срезов

Упорядоченный список. Оркестратор берёт первый со статусом `todo` после текущего / после ship.

Статусы: `todo` · `in_progress` · `shipped` · `merged` · `skipped`

| id   | slug                     | status      | notes                                                                    |
| ---- | ------------------------ | ----------- | ------------------------------------------------------------------------ |
| t1   | meal-plan-add-panel      | merged      | 5a · MealPlanAddPanel влит в эпик                                        |
| t1r  | meal-plan-slot-entry-row | merged      | 5b · https://github.com/sakralbar0192/meal-planning/pull/16              |
| t2.1 | nutrition-schema         | in_progress | T2.1 · persist КБЖУ + amountGrams; ветка `feature/t2.1-nutrition-schema` |

Добавляйте следующие строки по мере планирования эпика, например:

```md
| t2 | example-slug | todo | Кратко цель среза |
```
