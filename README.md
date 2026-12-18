---
description: "Zero-dependency TypeScript Common SDK (@de-braighter/sdk) governed by Central SpecYard."
---

# `@de-braighter/sdk` — TypeScript Common SDK

Zero-dependency TypeScript Common SDK for `de-braighter` repositories, governed as Customer #1 on Central SpecYard (`https://specyard.de-braighter.cloud/mcp`).

## Token-Free Installation

Install directly from the verified public GitHub Release tarball (zero registry tokens required in CI, Docker builds, or pull-GitOps VMs):

```bash
npm install https://github.com/de-braighter/sdk/releases/download/v0.1.0/de-braighter-sdk-0.1.0.tgz
```

## Guard Clauses (`throwWhen` & `throwUnless`)

```ts
import { throwUnless, throwWhen } from "@de-braighter/sdk";

export function verifyOrderLimit(tenantId: string | undefined, amount: number, limit: number): string {
  throwUnless(tenantId, () => new Error("Missing tenantId"));
  throwWhen(amount > limit, () => new RangeError(`Amount ${amount} exceeds ${limit}`));
  return tenantId;
}
```

## Quick Verification

```bash
npm test
npm run build
npm run validate
```
