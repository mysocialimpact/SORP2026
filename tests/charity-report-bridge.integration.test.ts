import assert from "node:assert/strict";
import { createHash, createHmac, randomBytes } from "node:crypto";
import test from "node:test";
import { POST } from "../src/app/api/charity-impact-workspace/route";

test("report requests use the authenticated SORP subject and an action-specific proof", async () => {
  const secret = randomBytes(48).toString("hex");
  const config = {
    VERCEL_ENV: "preview",
    SORP_BACKEND_ORIGIN: "https://accounts.example.invalid",
    SORP_MID_REVIEW_ENABLED: "true",
    SORP_MID_REVIEW_PREVIEW_ORIGIN: "https://fixture-marcuswarry.vercel.app",
    SORP_MID_REVIEW_SERVICE_SECRET: secret,
    SORP_AUTH_CUTOVER_ENABLED: "false",
  };
  const before = Object.fromEntries(Object.keys(config).map(key => [key, process.env[key]]));
  Object.assign(process.env, config);
  const original = globalThis.fetch;
  let upstreamCalls = 0;
  let signedIn = true;
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    if (url === config.SORP_BACKEND_ORIGIN + "/api/readiness-account") {
      return Response.json({ signedIn, account: { id: "fixture-account-id", name: "Fixture", email: "fixture@example.invalid" } });
    }
    assert.equal(url, config.SORP_MID_REVIEW_PREVIEW_ORIGIN + "/api/integrations/sorp/v2/review");
    assert.equal(init?.redirect, "error");
    const headers = new Headers(init?.headers);
    assert.equal(headers.get("cookie"), null);
    const [proof, signature] = headers.get("authorization")!.replace(/^SORP-Review /, "").split(".");
    assert.equal(signature, createHmac("sha256", secret).update(proof).digest("hex"));
    const claims = JSON.parse(Buffer.from(proof, "base64url").toString());
    assert.deepEqual(claims.actor, { id: "fixture-account-id", authority: "sorp-platform", email: "fixture@example.invalid", name: "Fixture", mailboxVerified: false });
    assert.equal(claims.issuer, "sorp2026");
    assert.equal(claims.audience, "mid-charity-review-v2");
    assert.equal(claims.action, "list");
    assert.equal(claims.bodyDigest, createHash("sha256").update("{}").digest("hex"));
    upstreamCalls++;
    return Response.json({ reports: [] });
  };
  const origin = "https://sorp2026.org";
  const call = (action: string, body: object, from = origin) => POST(new Request(origin + "/api/charity-impact-workspace/?action=" + action, {
    method: "POST", body: JSON.stringify(body), headers: { origin: from, host: "sorp2026.org", "content-type": "application/json", cookie: "msi_sorp_session=synthetic" },
  }));
  try {
    assert.equal((await call("list", {})).status, 200);
    assert.equal((await call("list", { actor: "another-owner" })).status, 400);
    assert.equal((await call("start", { id: "11111111-1111-4111-8111-111111111111", framework: "report" })).status, 400);
    assert.equal((await call("list", {}, "https://other.example.invalid")).status, 403);
    signedIn = false;
    assert.equal((await call("list", {})).status, 401);
    assert.equal(upstreamCalls, 1);
  } finally {
    globalThis.fetch = original;
    for (const [key, value] of Object.entries(before)) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  }
});
