import test from "node:test";
import assert from "node:assert/strict";
import { contributionDatabaseFailure, contributionDatabaseFingerprint } from "../../src/lib/contribution/diagnostics.ts";

test("guest contribution diagnostics distinguish configuration-adjacent database errors without including protected details", () => {
  for (const [code, category] of [
    ["42P01", "rate_table_missing"], ["42501", "rate_table_permission"],
    ["28P01", "database_authentication"], ["25006", "database_read_only"],
    ["ENOTFOUND", "database_dns"], ["ETIMEDOUT", "database_connection_timeout"],
  ]) {
    const error = { code, message: "postgresql://server/private", detail: "do not record" };
    assert.equal(contributionDatabaseFailure(error), category);
    assert.equal(contributionDatabaseFailure({ cause: error }), category);
  }
  for (const cause of [null, "secret", { code: "constructor" }, { code: "private-unrecognised-value" }])
    assert.equal(contributionDatabaseFailure(cause), "database_unknown");
});

test("database-location diagnostics hash only canonical Neon endpoint and actual database", () => {
  const direct = "postgresql://reader:private@ep-demo.eu-central-1.aws.neon.tech/wrong";
  const pooled = "postgresql://owner:changed@ep-demo-pooler.eu-central-1.aws.neon.tech/another?options=private";
  const result = contributionDatabaseFingerprint(direct, "actual_db");
  assert.match(result, /^[a-f0-9]{24}$/);
  assert.equal(result, contributionDatabaseFingerprint(pooled, "actual_db"));
  assert.notEqual(result, contributionDatabaseFingerprint(pooled, "different_db"));
  assert.notEqual(result, contributionDatabaseFingerprint(direct.replace("ep-demo", "ep-new"), "actual_db"));
  assert.equal(contributionDatabaseFingerprint(direct.replace("neon.tech", "another.example"), "actual_db"), null);
  assert.equal(contributionDatabaseFingerprint("not a URL", "actual_db"), null);
  assert.equal(contributionDatabaseFingerprint(direct, "leak?no"), null);
});
