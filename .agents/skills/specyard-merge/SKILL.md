---
name: specyard-merge
description: >-
  Verifies green Yardmaster CI, up-to-date CLEAN branch status, checkbox-free
  rationale body, and AI trailers before squash-merging a GitHub PR and syncing
  local main. Use when the user confirms merging an open PR; not for git rebases.
---

# SpecYard Governed Squash Merge

Executes preflight verification and backtick-safe squash merges onto `main` once CI is green and the human operator has explicitly confirmed merging.

## Prerequisites

- Open, non-draft GitHub pull request targeting `main` with `yardmaster` passing.
- Clean local Git working tree (`git status --short` empty) and authenticated `gh` CLI.

## Steps

1. Run [squash-merge.mjs](./scripts/squash-merge.mjs) in `--dry-run` mode to verify `mergeStateStatus === "CLEAN"`, green `yardmaster` status check, Conventional Commit title, checkbox-free rationale body, and valid `AI-*` trailers:
   ```bash
   node ./scripts/squash-merge.mjs --pr <number> --dry-run
   ```
2. If `readyToMerge` is `false`, report the `violations` list to the user and do not merge.
3. Once the Confirmation Gate below is satisfied, execute the governed squash merge and local `main` fast-forward sync:
   ```bash
   node ./scripts/squash-merge.mjs --pr <number> --confirm
   ```

## Confirmation Gate

- Never pass `--confirm` unless the user has explicitly instructed to merge this pull request (for example, replying `merge`) **after** all required CI checks turned green.

## Verification

- Confirm the JSON output reports `"merged": true` and a non-empty `mainSha`, and verify `git log -1 --oneline` on local `main` matches the squash commit.
