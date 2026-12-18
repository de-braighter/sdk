---
id: bp-declarative-guard-clauses
type: blueprint
status: active
scope: "{src,tests}/**"
implements:
  - brief-declarative-guard-clauses
yard_items:
  - concept-readable-code-and-naming
  - concept-safe-execution-and-boundaries
  - concept-strict-modular-typescript
  - concept-node-native-testing
  - concept-architectural-fitness-functions
summary: >-
  Evaluates guard-clause API signatures and designs the zero-dependency
  throwWhen and throwUnless module structure for @de-braighter/sdk v0.1.0.
tags:
  - blueprint
  - sdk
  - guards
  - typescript
---

# SDK Blueprint 01: Zero-Dependency `throwWhen` and `throwUnless` Guard Clauses

## Context and Architectural Goals

Implements [SDK Brief 01](../briefs/01-declarative-guard-clauses-brief.md) using the curated Central SpecYard assortment for `sdk-core`, eliminating repetitive `if (...) { throw new ... }` boilerplate without sacrificing lazy error construction or TypeScript `asserts condition` narrowing.

## Option Evaluation: Error Argument Contract

| Criterion | Option A: Eager `Error` Instance Only | Option B: Lazy `() => Error` Factory Only | Option C: Union `Error \| (() => Error)` (`ErrorSupplier`) |
| :--- | :--- | :--- | :--- |
| **Happy-Path Allocation** | Allocates `Error` + stack trace on every call | Zero allocation when condition holds | Zero allocation when using `() => new ...` |
| **Call-Site Ergonomics** | Shortest for pre-built static errors | Verbose when an `Error` instance already exists | Supports both lazy factories and pre-built errors |
| **Type Safety** | Preserves `Error` subtype | Preserves `Error` subtype | Preserves `ThrownError extends Error` across both forms |

### Selected Option

**Option C (`ErrorSupplier<ThrownError>`)** paired with both `throwWhen` (boolean failure predicate) and `throwUnless` (`asserts condition` narrowing guard).

## Solution Design

```mermaid
flowchart LR
  Guards["src/core/guards.ts (throwWhen + throwUnless + ErrorSupplier)"] --> Exports["package.json exports (. and ./guards)"]
  Tests["tests/guards.test.ts (node:test + TS Narrowing Checks)"] --> Guards
```

1. **`src/core/guards.ts`:** Pure core module exporting `ErrorSupplier`, `throwWhen`, and `throwUnless` with zero external imports, zero barrel chains, and `<= 1` control-flow nesting depth.
2. **`package.json` exports:** Exposes `.` and `./guards` directly from `./dist/core/guards.js` with TypeScript `.d.ts` declarations.

## Verification Plan

1. **Unit & Narrowing Suite (`tests/guards.test.ts`):** Verify via `node --test` that `throwWhen(false, factory)` never invokes `factory`, `throwWhen(true, ...)` throws custom `Error` subclasses, and `throwUnless(candidate, ...)` narrows `string | undefined` under `noUncheckedIndexedAccess: true`.
2. **Release Preflight:** Verify `npm run build`, `npm run validate`, and `npm pack --dry-run` before tagging `v0.1.0`.
