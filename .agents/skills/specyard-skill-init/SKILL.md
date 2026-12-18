---
name: specyard-skill-init
description: >-
  Scaffolds a four-tier-governed SpecYard skill package (SKILL.md, README.md,
  scripts, and evals) inside a Yard Product Box with dry-run checks. Use when
  initializing a new Yard skill; do not use to compile or merge PRs.
---

# SpecYard Governed Skill Scaffolder

Scaffolds a complete six-file cross-agent skill package (`SKILL.md`, `README.md`, `scripts/`, and four-tier `evals/`) inside an existing Yard Product Box while enforcing workspace path containment and third-person trigger metadata.

## Prerequisites

- Existing Yard Product Box directory containing `datasheet.md` under `yard/<sector>/<shop>/<box>/`.
- Node.js `>= 22.18` runtime.

## Steps

1. Run [init-skill.mjs](./scripts/init-skill.mjs) in `--dry-run` mode first to validate the target Product Box path, `kebab-case` skill name, third-person description, and planned six-file layout without writing to disk:
   ```bash
   node ./scripts/init-skill.mjs --dry-run --box-dir "yard/<sector>/<shop>/<box>" --skill "<skill-name>" --description "<third-person summary and trigger guidance>"
   ```
2. Review the JSON dry-run output (`targetSkillDirectory`, `mutatesState`, `plannedFiles`) with the user.
3. Once confirmed, run [init-skill.mjs](./scripts/init-skill.mjs) with `--confirm` to create the six skill files, then customize the generated script and scenarios and run `npm run eval-skill` to stamp `evals/receipt.json`.

## Confirmation Gate

- Never pass `--confirm` until `--dry-run` has succeeded and the target Product Box and skill name are confirmed; if the target `skills/<skill-name>` folder already exists, stop and ask the user instead of overwriting files.

## Verification

- Run `npx specyard eval-skill . <skill-name>` and `npx specyard validate` to confirm Tier-1 tests, Tier-2 dual-doc lint, Tier-3 triggers, and Tier-4 sandbox scenarios pass with a fresh `evals/receipt.json`.
