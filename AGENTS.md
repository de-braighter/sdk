---
description: "SpecYard instant orientation, repository receipts, and sector-grouped Yard Map."
generated_by: "specyard compile — do not edit directly; update specyard.yaml, briefs/, blueprints/, yardmaster/, or yard/"
---

# AGENTS.md — SpecYard Orientation and Yard Map

## Instant Orientation and Phase Gates

- **Workbench:** `sdk` (`closed-world`, language: `en`)
- **Metamodel Zones:** `briefs/` (what & why) -> `blueprints/` (`implements` brief, selects `yard_items`) -> `yard/<sector>/<shop>/` (closed-world shops) -> `yardmaster/` (rules & CI).
- **Mandatory STOP Gates:** `status: draft` is a proposal ONLY. You MUST NOT modify production code or `package.json` until both the brief and blueprint are `status: active` and all required yard items are `active` on the repository's `adopted` receipt.
- **Before Writing Code:** Call MCP `get_repo_rules(repo_id)` to load all mandatory coding, architecture, validation, and testing rules for the target repository.

## Repository Map and Receipts

| Repo ID | Path | Stack | Adopted Receipt | Role |
| :--- | :--- | :--- | :--- | :--- |
| `sdk-core` | `.` | `typescript-node` | `concept-agent-security-boundaries@1.0.0`, `concept-portable-agent-skills@1.1.0`, `concept-ai-first-markdown@1.0.0`, `concept-ubiquitous-language-glossary@1.0.0`, `concept-readable-code-and-naming@1.1.0`, `concept-safe-execution-and-boundaries@1.1.0`, `concept-strict-modular-typescript@1.0.0`, `concept-node-native-testing@1.0.0`, `concept-architectural-fitness-functions@1.0.0`, `concept-github-squash-delivery@1.1.0` | Zero-dependency TypeScript Common SDK providing declarative guard clauses and shared domain primitives. |

## Sector-Grouped Yard Map (Triage Before Browsing)

Resolve your shopping list via MCP `get_catalog(repo_id, shopping_list)`, orient on this map, consult `enter_shop` / `compare_items` when options compete, and load assembly rules via `get_datasheet(id)`:

| Sector | Shop | Source | Mandatory Purchases | When to Visit | When NOT to Visit |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `ai-engineering` | `agent-security` (`shop-agent-security`) | `central` | `concept-agent-security-boundaries@1.0.0` | Before exposing MCP tools, authoring state-mutating agent skills, parsing untrusted external text/PRs, or configuring agent plugins and CI runners. | For general language subprocess/TLS/lockfile rules (security-boundaries) or non-security skill documentation structure (agent-skills). |
| `ai-engineering` | `agent-skills` (`shop-agent-skills`) | `central` | `concept-portable-agent-skills@1.1.0` | Before authoring, bundling, documenting, or evaluating any cross-agent skill (SKILL.md) for Antigravity, Claude Code, or Codex in any Yard sector. | For always-on repository rules (yardmaster/), static architecture datasheets without executable runbooks, or TypeScript application module rules (typescript-coding). |
| `ai-engineering` | `context-authoring` (`shop-context-authoring`) | `central` | `concept-ai-first-markdown@1.0.0`, `concept-ubiquitous-language-glossary@1.0.0` | When establishing Markdown specification standards, onboarding documentation templates, or domain-vocabulary glossaries with forbidden-synonym drift checks. | For executable SKILL.md runbooks (agent-skills), programming-language control-flow limits (code-readability), or Zod TypeScript parser code (schema-validation). |
| `software-engineering` | `automated-testing` (`shop-automated-testing`) | `central` | `concept-node-native-testing@1.0.0` | When setting up test runners, writing unit/AST verification suites, or testing CLI and MCP stdio protocol roundtrips. | For production runtime input validation (`schema-validation`) or general TypeScript source structure (`typescript-coding`). |
| `software-engineering` | `code-readability` (`shop-code-readability`) | `central` | `concept-readable-code-and-naming@1.1.0` | Before writing or refactoring source or test code in any programming language to apply part-of-speech naming, Command-Query verbs, and cognitive-load limits. | For language-specific TypeScript compiler flags (typescript-coding), system topology (application-architecture), or Markdown formatting (markdown-authoring). |
| `software-engineering` | `delivery-governance` (`shop-delivery-governance`) | `central` | `concept-github-squash-delivery@1.1.0` | When configuring Git branch workflows, pull-request templates, commit/PR provenance trailers, GitHub Actions CI gates, or PR/merge automation skills. | For internal application module architecture (`application-architecture`), TypeScript syntax conventions (`typescript-coding`), or unit test runners (`automated-testing`). |
| `software-engineering` | `security-boundaries` (`shop-security-boundaries`) | `central` | `concept-safe-execution-and-boundaries@1.1.0` | Before spawning child processes, resolving filesystem paths from manifests or inputs, making network calls, or auditing dependency lockfiles. | For frontmatter schema syntax (schema-validation), identifier naming style (code-readability), or pull-request trailer rules (delivery-governance). |
| `software-engineering` | `typescript-coding` (`shop-typescript-coding`) | `central` | `concept-strict-modular-typescript@1.0.0` | Before authoring or refactoring TypeScript source files (`src/**/*.ts`) to apply strict typing, pure-function boundaries, error structure, and module sizing rules. | For high-level system topology (`application-architecture`), external schema libraries (`schema-validation`), or test runner setup (`automated-testing`). |

## Active Briefs, Blueprints, and Yardmaster Rules

| Entity ID | Type | Scope | When to Read (Summary) | File |
| :--- | :--- | :--- | :--- | :--- |
| `brief-declarative-guard-clauses` | `brief` | `global` | Defines the v0.1.0 requirements for @de-braighter/sdk declarative precondition guard clauses (throwWhen and throwUnless) eliminating repetitive if-throw blocks. | [01-declarative-guard-clauses-brief.md](briefs/01-declarative-guard-clauses-brief.md) |
| `bp-declarative-guard-clauses` | `blueprint` | `{src,tests}/**` | Evaluates guard-clause API signatures and designs the zero-dependency throwWhen and throwUnless module structure for @de-braighter/sdk v0.1.0. | [01-declarative-guard-clauses-blueprint.md](blueprints/01-declarative-guard-clauses-blueprint.md) |
