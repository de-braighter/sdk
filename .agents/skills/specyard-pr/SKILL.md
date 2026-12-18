---
name: specyard-pr
description: >-
  Classifies branch diffs into brief, blueprint, or implementation phases,
  computes exact session tokens, and opens commit-clean GitHub PRs via file I/O.
  Use when preparing or opening a SpecYard PR; do not use to merge PRs.
---

# SpecYard Governed Pull-Request Preparation

Prepares a phase-isolated commit and GitHub pull request with a checkbox-free rationale body and exact `AI-*` provenance trailers while avoiding shell backtick-escaping bugs.

## Prerequisites

- Clean branch cut from up-to-date `origin/main` (never directly on `main`).
- Authenticated `gh` CLI (`gh auth status`) and Node.js `>= 22.18`.
- `npm run compile` and `npm run validate` passing locally before opening the PR.

## Steps

1. Run [prepare-pr.mjs](./scripts/prepare-pr.mjs) in `--dry-run` mode first to verify three-PR phase isolation, Conventional Commit title alignment, checkbox-free rationale length, and exact transcript token summation:
   ```bash
   node ./scripts/prepare-pr.mjs --dry-run --base origin/main --title "<title>" --why "<rationale>" --changes "<bullets>" --agent "<agent>" --model "<model>" --effort "<effort>" --transcript "<transcript.jsonl>"
   ```
2. Review the JSON dry-run output (`phase`, `changedFiles`, `tokens`, `body`). If `--transcript` is unavailable in the current agent runtime, omit `--transcript` so `AI-Tokens` defaults deterministically to `unavailable` (never estimate).
3. Execute [prepare-pr.mjs](./scripts/prepare-pr.mjs) with `--create` (or `--edit <prNumber>`) to write the UTF-8 body file and invoke `gh pr create --body-file` without shell interpolation.

## Confirmation Gate

- If `prepare-pr.mjs --dry-run` reports a cross-phase file mix (`yardmaster-phase-isolation`), stop immediately and ask the user how to split the changes across separate PRs rather than forcing a mixed PR.

## Verification

- Confirm `gh pr view <number> --json title,mergeStateStatus` returns the expected title and intact Markdown backticks, and watch `gh pr checks <number> --watch` until `yardmaster` passes.
