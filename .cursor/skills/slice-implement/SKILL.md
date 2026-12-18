---
name: slice-implement
description: >-
  Implements an approved meal-planning slice (code, format, lint, tests). Use
  when phase is implement or fix in the slice pipeline, or the user asks to
  implement an approved slice plan.
---

# Slice implement

Follow `.agents/` (especially `workflow.md`, `frontend.md` / `backend.md`, `mockups.md`, `boundaries.md`).

## Preconditions

- Plan approved (`ok` / `делай` / `approved`) or orchestrator says `planApproved`.
- Work only on the slice branch from state / user.

## Do

1. Implement **only** the approved plan (or only blocking review findings in `fix` phase).
2. Match existing code style; Vue: `<script setup>`, scoped CSS; no unneeded deps.
3. UI only per mockups / vibma — no extra screens or controls.
4. Before handoff: `npm run format`, then project lint and tests; fix failures.
5. Return: short summary, key paths, remaining risks. Do not start the next slice.

## Do not

- Self-review as a substitute for `slice-review`.
- `git commit` / `git push` / `gh pr` (ship skill only).
- Expand scope past plan / findings.
- Copy from forbidden legacy trees (see project rules).
