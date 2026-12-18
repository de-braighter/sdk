---
id: brief-declarative-guard-clauses
type: brief
status: active
scope: "global"
summary: >-
  Defines the v0.1.0 requirements for @de-braighter/sdk declarative precondition
  guard clauses (throwWhen and throwUnless) eliminating repetitive if-throw blocks.
tags:
  - requirements
  - sdk
  - guards
  - readability
  - typescript
---

# SDK Brief 01: Declarative Guard Clauses (`throwWhen` and `throwUnless`)

Across TypeScript services and Yard starter modules, domain validation and boundary checks repeat multi-line `if (condition) { throw new CustomError(...); }` blocks that inflate nesting depth and obscure happy-path control flow. `@de-braighter/sdk` establishes a zero-dependency Common SDK starting with `throwWhen` and `throwUnless`.

## Problem Statement

1. **Repetitive Guard Boilerplate:** Multi-line `if (...) { throw new ... }` blocks dominate boundary parsers, authorization guards, and cryptographic verifiers.
2. **Eager Allocation Risk:** Naive helper functions that require an already-constructed `new Error(...)` allocate stack traces and formatted strings on every happy-path call.
3. **TypeScript Narrowing Asymmetry:** TypeScript's `asserts condition` control-flow narrowing only narrows truthy assertions, so negated `throwWhen(!value, ...)` calls cannot narrow `T | undefined` to `T` without a positive `throwUnless` counterpart.

## Functional Requirements

1. **`throwWhen(condition, errorOrFactory)`:**
   - MUST throw the supplied `Error` (or invoke `() => Error`) if and only if `condition` is `true`.
   - MUST NOT invoke a factory function when `condition` is `false`.
   - MUST declare a `condition: true => never` overload alongside `condition: boolean => void`.
2. **`throwUnless(condition, errorOrFactory): asserts condition`:**
   - MUST throw the supplied `Error` (or invoke `() => Error`) when `condition` is falsy (`false`, `null`, `undefined`, `0`, `""`, `NaN`).
   - MUST narrow TypeScript types (`T | undefined | null -> T` and `typeof` / discriminated-union predicates) via `asserts condition`.
3. **Zero Runtime Dependencies:** `@de-braighter/sdk` MUST ship with zero runtime `dependencies` and full ESM + `.d.ts` declarations on GitHub Packages.

## Acceptance Criteria

| ID | Criterion |
| :--- | :--- |
| **AC-1** | `Brief 01`, `Blueprint 01`, and Phase-3 implementation land in three phase-isolated PRs with green `yardmaster` CI against Central SpecYard. |
| **AC-2** | `throwWhen` and `throwUnless` support both direct `Error` instances and lazy `() => Error` factories, verified by `node:test` unit and TypeScript narrowing assertions. |
| **AC-3** | `@de-braighter/sdk@0.1.0` publishes cleanly to GitHub Packages and is registered as a Yard Product Box authorizing `allowed_packages: ["@de-braighter/sdk"]`. |
