import test from "node:test";
import assert from "node:assert/strict";
import { contributionDatabaseFailure } from "../../src/lib/contribution/diagnostics.ts";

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
