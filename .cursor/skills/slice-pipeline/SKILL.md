---
name: slice-pipeline
description: >-
  Orchestrates meal-planning slice pipeline (plan → implement → review/fix →
  ship → next plan). Use when the user asks for пайплайн, slice pipeline,
  orchestrator, auto MR chain, or to continue the next backlog slice.
---

# Slice pipeline orchestrator

Read and follow [`.agents/pipeline.md`](../../../.agents/pipeline.md), [`.agents/workflow.md`](../../../.agents/workflow.md), and the rest of `.agents/` before acting.

## Bootstrap

1. If `.agents/pipeline/state.json` is missing, copy from `state.example.json`. Read `state.json` and `.agents/pipeline/backlog.md`.
2. Confirm current git branch matches `state.branch` (or create/checkout the slice branch per pipeline.md).
3. Set `state.mode` to `"pipeline"` and persist phase changes to `state.json` after every transition.
4. If `core.hooksPath` is not `.githooks`, remind once: `git config core.hooksPath .githooks` (do not change git config unless the user asks).

## Phase loop

### `idle` / start

Pick the `in_progress` backlog row, else first `todo`. Fill `sliceId`, `slug`, `branch`, `baseBranch` (stacked parent or epic). → `plan`.

### `plan`

Write a short plan (goal, work items, out of scope, areas). **Stop and wait** for user «ок» / «делай» / «approved». Do not code.

On approval: `planApproved=true` → `implement`.

### `implement`

Run role skill [slice-implement](../slice-implement/SKILL.md) (prefer a fresh subagent with that skill’s instructions copied into the task prompt). On success → `review`, `reviewIteration=0`.

### `review`

Run [slice-review](../slice-review/SKILL.md) as a **separate** subagent (fresh context). Expect JSON-ish summary: `blocking[]`, `nonBlocking[]`, `verdict` (`pass` | `fix`).

- `pass` → `ship`
- `fix` and `reviewIteration < maxReviewIterations` → `fix`
- `fix` and iterations exhausted → stop; ask user: ship anyway or more fixes

### `fix`

Re-run implement scoped **only** to blocking findings. Increment `reviewIteration`. → `review`.

### `ship`

Run [slice-ship](../slice-ship/SKILL.md). On success store `prUrl`, mark backlog row `shipped`, → `awaiting_merge`.

### `awaiting_merge`

Report PR URL. Do **not** merge. Mark backlog current as needed; load next `todo` into state; → `next_plan`.

### `next_plan`

Create/checkout next stacked branch from previous slice HEAD. Write next plan. **Stop for «ок».** Then same loop.

If backlog empty → `idle`, report epic slices done (pending user merges).

## Hard rules

- Human gates only: plan approval + merge. Full auto inside a slice after «ок».
- Never `gh pr merge`. Never force-push unless user asked.
- Never add `Co-authored-by: Cursor` (hooks + ship skill).
- Do not invent UI outside mockups (`.agents/mockups.md`).
- Large work: one agreed slice, then next plan — do not implement the whole epic in one branch.

## Handoff prompt template (subagent)

Include: slice id/slug, branch, baseBranch, approved plan text, paths, phase, review findings (if fix), link to `.agents/*` rules summary, and “return a short status + file list when done”.
