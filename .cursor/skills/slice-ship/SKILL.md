---
name: slice-ship
description: >-
  Ships a finished meal-planning slice: logical commits, push, and gh pr create
  into the feature/stacked base. Use in pipeline ship phase or when the user
  explicitly asks to commit/push/MR a slice. Strips Cursor co-author trailers.
---

# Slice ship

Only after implement + review pass (or user override after review limit). Follow `.agents/pipeline.md`.

## Preconditions

- On slice branch; dirty tree is the slice work.
- `git config core.hooksPath` should be `.githooks` (remind if not).
- Base branch = `state.baseBranch` (stacked parent or `feature/nutrition-family-planning`).

## Do

1. `npm run format` + lint + tests if not just run; fix only breakage from format.
2. Split into logical commits (why-focused messages, Russian or English matching repo log). Example:

```bash
git add path/one path/two
git commit -m "$(cat <<'EOF'
Зачем эта часть.

EOF
)"
```

3. Ensure no commit message contains `Co-authored-by:` with `Cursor` (hook strips; still do not add it).
4. `git push -u origin HEAD`
5. Create MR/PR:

```bash
gh pr create --base "<baseBranch>" --title "<slice id>: <short why>" --body "$(cat <<'EOF'
## Summary
- …

## Test plan
- [ ] …

EOF
)"
```

6. Return: commit list, `prUrl`, base branch. Update caller/orchestrator state: `phase=awaiting_merge`, `prUrl=…`.

## Do not

- `gh pr merge` / enable auto-merge.
- Force-push unless the user explicitly asked.
- Change `git config` user.\* or global settings.
- Implement new feature work; only commit-message-driven tiny fixes if a commit split requires a path move (prefer no code changes).
- Put Cursor (or any IDE) in `Co-authored-by`.
