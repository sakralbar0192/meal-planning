# Пайплайн срезов (orchestrator)

Режим автоматической смены ролей для этапов T\*.\*. Включается, когда пользователь просит пайплайн / slice pipeline / оркестратор, или когда читается skill `slice-pipeline`.

Ручной режим трёх чатов из [workflow.md](workflow.md) остаётся fallback: если пайплайн не включён — не коммитить, не пушить, роли не смешивать.

## Гейты человека

Только эти стопы требуют ответа пользователя:

1. **План среза** — код только после «ок» / «делай» / «approved».
2. **Merge МР** — агент создаёт МР в `feature/nutrition-family-planning`, но **не мержит**.

После «ок» плана: implement → review ↔ fix → ship (commit / push / MR) → план следующего среза — **без** повторных подтверждений внутри среза.

## State machine

Фазы в [pipeline/state.json](pipeline/state.json) (см. [pipeline/state.example.json](pipeline/state.example.json)):

```text
idle → plan → implement → review → fix → ship → awaiting_merge → next_plan → …
```

| phase           | Кто / skill        | Делает                                      | Не делает                          |
| --------------- | ------------------ | ------------------------------------------- | ---------------------------------- |
| `plan`          | orchestrator       | План среза, ждёт «ок»                       | Код, git                           |
| `implement`     | `slice-implement`  | Код по плану, format/lint/tests             | Ревью себя, commit, следующий срез |
| `review`        | `slice-review`     | Diff-ревью, список findings                 | Правки кода, commit                |
| `fix`           | `slice-implement`  | Правки по findings                          | Новый scope вне findings           |
| `ship`          | `slice-ship`       | Коммиты, push, `gh pr create`               | Merge, новый код фичи              |
| `awaiting_merge`| orchestrator       | Сообщает URL МР; готовит next plan          | `gh pr merge`                      |
| `next_plan`     | orchestrator       | План следующего из backlog; ждёт «ок»       | Код до «ок»                        |

Лимит цикла review↔fix: **3**. После 3-й итерации с открытыми blocking findings — стоп и вопрос пользователю.

## Ветки (stacked)

- Эпик-база: `feature/nutrition-family-planning`.
- Срез N: `feature/<id>-<slug>`, от **головы предыдущего среза** (если его МР ещё не влит) или от `feature/nutrition-family-planning` (если предыдущий уже в фиче).
- Base для `gh pr create`: предыдущая slice-ветка, иначе `feature/nutrition-family-planning`.
- Цепочка МР должна вливаться **по порядку** backlog.

Не коммитить срез прямо в ветку фичи.

## Состояние и backlog

- Backlog: [pipeline/backlog.md](pipeline/backlog.md) — упорядоченный список срезов.
- Схема: [pipeline/state.example.json](pipeline/state.example.json). Живое состояние: `.agents/pipeline/state.json` (в `.gitignore`; при отсутствии скопировать из example).
- После каждой смены фазы оркестратор обновляет `state.json`.

## Git в фазе ship

Разрешено только skill `slice-ship` (или оркестратор, явно выполняющий ship):

- `git add` / `git commit` / `git push -u origin HEAD`
- `gh pr create` (base = stacked parent или feature)

Запрещено всегда в пайплайне:

- `gh pr merge` / auto-merge
- `git push --force` без явной просьбы пользователя
- менять `git config` user.\*
- trailers `Co-authored-by: …Cursor…` — см. [.githooks/prepare-commit-msg](../.githooks/prepare-commit-msg)

Перед первым ship в клоне: `git config core.hooksPath .githooks` (один раз на машину; агент может напомнить, не меняет global config без просьбы).

## Критерий «срез готов к ship»

1. План был одобрен.
2. Format + lint + tests зелёные (как в workflow).
3. Review: нет blocking findings **или** лимит итераций исчерпан и пользователь велел ship всё равно.
4. Diff — завершённый инкремент (~500 строк — ориентир, не жёсткий лимит).

## Старт

Пользователь: «пайплайн» / «slice pipeline» + что делать (или «следующий из backlog»).

Оркестратор читает `.agents/*`, `backlog.md`, `state.json` → выставляет phase `plan` → пишет план → ждёт «ок» → дальше по таблице.
