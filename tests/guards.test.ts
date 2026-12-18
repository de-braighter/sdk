import assert from "node:assert/strict";
import test from "node:test";
import { throwUnless, throwWhen } from "../src/core/guards.ts";

class DomainInvariantError extends Error {
  public readonly code: string;

  public constructor(code: string, message: string) {
    super(message);
    this.name = "DomainInvariantError";
    this.code = code;
  }
}

test("throwWhen skips lazy factory evaluation and does not throw when condition is false", () => {
  let factoryCallCount = 0;
  throwWhen(false, () => {
    factoryCallCount += 1;
    return new DomainInvariantError("unexpected", "Should not construct error");
  });
  assert.equal(factoryCallCount, 0);
});

test("throwWhen throws custom Error from lazy factory or direct instance when condition is true", () => {
  assert.throws(
    () =>
      throwWhen(
        5 > 3,
        () => new DomainInvariantError("limit_exceeded", "Value exceeded maximum"),
      ),
    (caught: unknown) =>
      caught instanceof DomainInvariantError &&
      caught.code === "limit_exceeded" &&
      caught.message === "Value exceeded maximum",
  );

  const prebuiltError = new DomainInvariantError("prebuilt", "Prebuilt failure");
  assert.throws(() => throwWhen(true, prebuiltError), prebuiltError);
});

test("throwUnless narrows nullable and union types via asserts condition and throws on falsy values", () => {
  const candidateTenantId = ["tenant-42"][0];
  let factoryEvaluated = false;
  throwUnless(candidateTenantId, () => {
    factoryEvaluated = true;
    return new DomainInvariantError("missing_tenant", "Tenant is required");
  });
  const narrowedLength: number = candidateTenantId.length;
  assert.equal(narrowedLength, 9);
  assert.equal(factoryEvaluated, false);

  const missingTenantId = ([] as string[])[0];
  assert.throws(
    () =>
      throwUnless(
        missingTenantId,
        () => new DomainInvariantError("missing_tenant", "Tenant is required"),
      ),
    DomainInvariantError,
  );
});
