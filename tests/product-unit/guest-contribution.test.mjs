import test from "node:test";
import assert from "node:assert/strict";
import { guestContribution } from "../../src/lib/contribution/guest.ts";

const origin = "https://sorp2026.org";
const session = "cs_live_testPaymentSession000a";
const clientSecret = session + "_secret_test000a";
const valid = { amountMinor: 500, attemptId: "ea255349-b236-4dc3-812f-eec4d32d0bd5" };
const request = (input, headers = {}, raw = false) => new Request(origin + "/api/voluntary-contribution", {
  method: "POST", headers: { origin, "content-type": "application/json", ...headers },
  body: raw ? input : JSON.stringify(input),
});
function fixture() {
  const calls = [];
  const rates = [];
  return {
    calls, rates,
    config: {
      key: "isolated-local-test-secret",
      origin,
      now: () => 1732000000000,
      rate: async (...args) => { rates.push(args); return true; },
      upstream: async (stage, body) => {
        calls.push([stage, body]);
        return stage === "checkout"
          ? { id: session, clientSecret, presentation: "embedded", privateRecord: "never share" }
          : { status: "paid", paymentType: "voluntary_support", email: "private.invalid" };
      },
    },
  };
}

test("guest checkout injects only voluntary embedded payment and stable idempotency; never relays client details", async () => {
  const { config, calls, rates } = fixture();
  const first = await guestContribution(request(valid, { "x-vercel-forwarded-for": "203.0.113.42", cookie: "unrelated_account=unused" }), "checkout", config);
  const retry = await guestContribution(request(valid), "checkout", config);
  assert.equal(first.status, 200);
  assert.equal(retry.status, 200);
  assert.deepEqual(calls[0], calls[1]);
  assert.deepEqual(Object.keys(calls[0][1]).sort(), ["amountMinor","band","idempotencyKey","paymentType","presentation","sessionId"].sort());
  assert.equal(calls[0][1].paymentType, "voluntary_support");
  assert.equal(calls[0][1].band, null);
  assert.equal(rates[0][1].length, 43);
  assert.equal(rates[0][2], rates[1][2]);
  assert.notEqual(rates[0][1], rates[1][1]);
  assert.deepEqual(await first.json(), { id: session, clientSecret, presentation: "embedded" });
  assert.match(first.headers.get("set-cookie"), /HttpOnly; Secure; SameSite=Strict; Max-Age=86400/);
  assert.match(first.headers.get("cache-control"), /no-store/);
});

test("guest checkout denies cross-origin, oversized, other billing modes, bad amounts and disabled Preview before database or Stripe", async () => {
  const { config, calls, rates } = fixture();
  assert.equal((await guestContribution(request(valid, { origin: "https://other.invalid" }), "checkout", config)).status, 403);
  assert.equal((await guestContribution(request(valid, { "sec-fetch-site": "cross-site" }), "checkout", config)).status, 403);
  for (const input of [
    { ...valid, paymentType: "human_review" }, { ...valid, presentation: "hosted" },
    { ...valid, email: "private.invalid" }, { ...valid, amountMinor: 99 }, { ...valid, amountMinor: 100001 },
    { ...valid, amountMinor: 500.5 }, { ...valid, attemptId: "not an attempt" }, [],
  ]) assert.equal((await guestContribution(request(input), "checkout", config)).status, 400);
  assert.equal((await guestContribution(request(" ".repeat(513), {}, true), "checkout", config)).status, 400);
  assert.equal((await guestContribution(request(valid), "checkout", null)).status, 503);
  assert.equal(calls.length, 0);
  assert.equal(rates.length, 0);
});

test("public status needs its own live voluntary session cookie and only returns non-sensitive status", async () => {
  const { config, calls } = fixture();
  const checkout = await guestContribution(request(valid), "checkout", config);
  const cookie = checkout.headers.get("set-cookie").split(";")[0];
  assert.equal((await guestContribution(request({ sessionId: session }), "status", config)).status, 403);
  assert.equal((await guestContribution(request({ sessionId: session }, { cookie: cookie.replace(/.$/, char => char === "X" ? "Y" : "X") }), "status", config)).status, 403);
  assert.equal((await guestContribution(request({ sessionId: session + "b" }, { cookie }), "status", config)).status, 403);
  assert.equal((await guestContribution(request({ sessionId: session }, { cookie }), "status", { ...config, now: () => config.now() + 86400001 })).status, 403);
  assert.equal(calls.length, 1);
  const status = await guestContribution(request({ sessionId: session }, { cookie }), "status", config);
  assert.deepEqual(await status.json(), { status: "paid", paymentType: "voluntary_support" });
  const wrong = await guestContribution(request({ sessionId: session }, { cookie }), "status",
    { ...config, upstream: async () => ({ status: "paid", paymentType: "human_review" }) });
  assert.equal(wrong.status, 502);
  const testSecret = await guestContribution(request(valid), "checkout", { ...config, upstream: async () => ({ presentation: "embedded", id: session.replace("live", "test"), clientSecret }) });
  assert.equal(testSecret.status, 502);
});

test("rate limit and database outage never reach payment provider", async () => {
  const { config, calls } = fixture();
  const limit = await guestContribution(request(valid), "checkout", { ...config, rate: async () => false });
  assert.equal(limit.status, 429);
  assert.equal(limit.headers.get("retry-after"), "600");
  assert.equal((await guestContribution(request(valid), "checkout", { ...config, rate: async () => { throw new Error("offline"); } })).status, 503);
  assert.equal(calls.length, 0);
});

test("checkout classifies upstream incompatibilities without logging payload or weakening the guards", async () => {
  const { config } = fixture();
  const reasons = [];
  for (const [payload, reason] of [
    [null, "upstream_payload_not_object"],
    [{ id: session, clientSecret }, "upstream_presentation_missing"],
    [{ presentation: "hosted", id: session, clientSecret }, "upstream_presentation_not_embedded"],
    [{ presentation: "embedded", clientSecret }, "upstream_session_id_missing"],
    [{ presentation: "embedded", id: "cs_test_sample00010000", clientSecret }, "upstream_test_session_on_live"],
    [{ presentation: "embedded", id: "opaque-provider-id", clientSecret }, "upstream_session_id_invalid"],
    [{ presentation: "embedded", id: session }, "upstream_client_secret_missing"],
    [{ presentation: "embedded", id: session, clientSecret: "unrelated-private-token" }, "upstream_client_secret_session_mismatch"],
    [{ presentation: "embedded", id: session, clientSecret: session + "_secret_" }, "upstream_client_secret_format_invalid"],
    [{ presentation: "embedded", id: session, clientSecret: session + "_secret_test\n" }, "upstream_client_secret_format_invalid"],
    [{ presentation: "embedded", id: session, clientSecret: session + "_secret_test value" }, "upstream_client_secret_format_invalid"],
    [{ presentation: "embedded", id: session, clientSecret: session + "_secret_" + "x".repeat(2049) }, "upstream_client_secret_format_invalid"],
  ]) {
    const result = await guestContribution(request(valid), "checkout", {
      ...config, upstream: async () => payload, report: (...args) => reasons.push(args),
    });
    assert.equal(result.status, 502);
    assert.deepEqual(reasons.at(-1), ["checkout", reason]);
    assert.equal(result.headers.get("set-cookie"), null);
    assert.equal(JSON.stringify(await result.json()).includes("upstream_"), false);
  }
});

test("checkout returns Stripe's bounded opaque secret unchanged with its live-session lease", async () => {
  const { config } = fixture();
  // Synthetic punctuation and size, not the production secret.
  const opaque = session + "_secret_head-A.b_~+" + "x".repeat(350);
  const response = await guestContribution(request(valid), "checkout", {
    ...config, upstream: async () => ({ id: session, clientSecret: opaque, presentation: "embedded" }),
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { id: session, clientSecret: opaque, presentation: "embedded" });
  assert.match(response.headers.get("set-cookie"), /HttpOnly; Secure; SameSite=Strict/);
  assert.match(response.headers.get("cache-control"), /no-store/);
});
