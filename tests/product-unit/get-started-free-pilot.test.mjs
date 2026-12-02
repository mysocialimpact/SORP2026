import assert from "node:assert/strict";
import test from "node:test";
import { freeAccountPilotEnabled } from "../../src/lib/sorp-auth/get-started-pilot-paths.ts";

test("free account experiment never runs in production or with global auth cutover", () => {
  const env = { ...process.env };
  try {
    delete process.env.SORP_AUTH_CUTOVER_ENABLED;
    process.env.SORP_GET_STARTED_FREE_ACCOUNT_PILOT = "true";
    process.env.VERCEL_ENV = "production";
    assert.equal(freeAccountPilotEnabled(), false);
    process.env.VERCEL_ENV = "preview";
    assert.equal(freeAccountPilotEnabled(), true);
    process.env.SORP_AUTH_CUTOVER_ENABLED = "true";
    assert.equal(freeAccountPilotEnabled(), false);
  } finally { process.env = env; }
});
