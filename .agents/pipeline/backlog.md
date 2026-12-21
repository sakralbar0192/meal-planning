# Backlog срезов

Упорядоченный список. Оркестратор берёт первый со статусом `todo` после текущего / после ship.

Статусы: `todo` · `in_progress` · `shipped` · `merged` · `skipped`

| id    | slug                        | status  | notes                                                          |
| ----- | --------------------------- | ------- | -------------------------------------------------------------- |
| t1    | meal-plan-add-panel         | merged  | 5a · MealPlanAddPanel влит в эпик                              |
| t1r   | meal-plan-slot-entry-row    | merged  | 5b · https://github.com/sakralbar0192/meal-planning/pull/16    |
| t2.1  | nutrition-schema            | merged  | T2.1 · https://github.com/sakralbar0192/meal-planning/pull/17  |
| t2.2  | nutrition-calc              | merged  | T2.2 · https://github.com/sakralbar0192/meal-planning/pull/18  |
| t2.3  | nutrition-autofill          | shipped | T2.3 · https://github.com/sakralbar0192/meal-planning/pull/19  |
| t2.4  | piece-to-grams              | shipped | T2.4 · https://github.com/sakralbar0192/meal-planning/pull/20  |
| t2.5a | product-nutrition           | shipped | T2.5a · https://github.com/sakralbar0192/meal-planning/pull/21 |
| t2.5b | ingredient-recipe-nutrition | shipped | T2.5b · https://github.com/sakralbar0192/meal-planning/pull/22 |
| t3.1  | family-norms-slots          | shipped | T3.1 · https://github.com/sakralbar0192/meal-planning/pull/23  |
| t3.2  | family-member-api           | shipped | T3.2 · https://github.com/sakralbar0192/meal-planning/pull/24  |
| t3.3  | family-ui                   | shipped | T3.3 · https://github.com/sakralbar0192/meal-planning/pull/25  |
| t4.1  | serving-mode-api            | shipped | T4.1 · https://github.com/sakralbar0192/meal-planning/pull/26  |
| t4.2  | share-calc                  | shipped | T4.2 · https://github.com/sakralbar0192/meal-planning/pull/27  |
| t4.3a | eaters-ui                   | shipped | T4.3a · https://github.com/sakralbar0192/meal-planning/pull/28 |
| t4.3b | portions-warning            | shipped | T4.3b · https://github.com/sakralbar0192/meal-planning/pull/29 |
| t4.4a | slot-deadlines              | shipped | T4.4a · https://github.com/sakralbar0192/meal-planning/pull/30 |
| t4.4b | shopping-scale              | shipped | T4.4b · https://github.com/sakralbar0192/meal-planning/pull/31 |
| t4.5  | shopping-ui                 | shipped | T4.5 · https://github.com/sakralbar0192/meal-planning/pull/32  |

Добавляйте следующие строки по мере планирования эпика, например:

```md
| t2 | example-slug | todo | Кратко цель среза |
```
