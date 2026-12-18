import assert from "node:assert/strict";
import test from "node:test";
import { SDK_PACKAGE_NAME } from "../src/index.ts";

test("SDK package bootstrap exports canonical package identifier", () => {
  assert.equal(SDK_PACKAGE_NAME, "@de-braighter/sdk");
});
