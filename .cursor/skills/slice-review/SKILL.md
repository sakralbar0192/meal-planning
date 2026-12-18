---
name: slice-review
description: >-
  Reviews a meal-planning slice diff against the approved plan and .agents
  rules. Use in pipeline review phase or when the user asks for a slice review.
  Does not edit code or commit.
---

# Slice review

Fresh-context review. Read the approved plan, `git diff` against `baseBranch` (from state), and `.agents/*`.

## Do

1. Check: plan coverage, out-of-scope creep, mockups/UI fidelity, naming, boundaries, tests for fragile logic, ~500-line orientation (note oversize, do not demand artificial shrink).
2. Classify findings as `blocking` or `nonBlocking`.
3. Return a compact report:

```text
verdict: pass | fix
blocking:
- [path] issue — why
nonBlocking:
- [path] note
```

`pass` only if no blocking items.

## Do not

- Edit files or run format “to help”.
- Commit, push, or open PRs.
- Start the next slice or rewrite the plan.
- Rubber-stamp: prefer concrete path-level notes.
