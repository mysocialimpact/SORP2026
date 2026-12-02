import assert from "node:assert/strict";
import test from "node:test";
import { CHARITY_INTAKE_RETURN, reportSignInReturn } from "../src/lib/sorp-auth/charity-review-auth-paths.ts";

test("report sign-in returns only to the private SORP workspace or intake", () => {
  const workspace = "/charity-impact-reports/workspace/";
  const review = workspace + "550e8400-e29b-41d4-a716-446655440000/";
  assert.equal(reportSignInReturn(workspace), workspace);
  assert.equal(reportSignInReturn(review), review);
  for (const value of ["//example.com", "https://sorp2026.org" + workspace, "/founder/", workspace + "../", workspace + "%2e%2e", workspace + "?next=https://example.com", undefined]) {
    assert.equal(reportSignInReturn(value), CHARITY_INTAKE_RETURN);
  }
});
