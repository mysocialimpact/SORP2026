import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest, NextResponse } from "next/server";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { GET, POST } from "../src/app/api/account-access/[provider]/[step]/route";
import { flowCookie, open, publicOrigin } from "../src/lib/sorp-auth/social";

test("Google account choice binds the verified email to the browser flow before issuing a SORP session", async t => {
  process.env.SORP_PROVIDER_BROKER_KEY = "synthetic-google-choice-test-secret-of-32-bytes";
  process.env.SORP_GOOGLE_CLIENT_ID = "synthetic-web-client";
  process.env.SORP_AUTH_CUTOVER_ENABLED = "false";
  const context = (step: string) => ({ params: Promise.resolve({ provider: "google", step }) });
  const address = (step: string) => publicOrigin + "/api/account-access/google/" + step + "/";
  const next = "/founder/roadmap/";
  const started = await GET(new NextRequest(address("start") + "?next=" + encodeURIComponent(next)), context("start"));
  const post = (step: string, cookie: string, fields: Record<string, string>, origin = publicOrigin) =>
    POST(new NextRequest(address(step), {
      method: "POST", headers: { origin, cookie: flowCookie + "=" + cookie }, body: new URLSearchParams(fields)
    }), context(step));
  const cookies = (response: Response) => {
    assert.ok(response instanceof NextResponse);
    return response.cookies;
  };
  const initial = cookies(started).get(flowCookie)!.value;
  const initialState = String((await open(initial, "flow")).state);
  const choice = { email: "Owner@Example.org", state: initialState };
  assert.equal((await post("choose", initial, choice, "https://unrelated.example")).status, 403);
  const selected = await post("choose", initial, choice);
  const cookie = cookies(selected).get(flowCookie)!.value;
  const flow = await open(cookie, "flow");
  assert.equal(flow.email, "owner@example.org");
  assert.notEqual(flow.state, initialState);

  const keys = await generateKeyPair("RS256");
  const jwk = { ...await exportJWK(keys.publicKey), kid: "fixture", alg: "RS256" };
  let exchanges = 0;
  t.mock.method(globalThis, "fetch", async (target: URL | string) => {
    if (String(target) === "https://www.googleapis.com/oauth2/v3/certs") return Response.json({ keys: [jwk] });
    assert.equal(String(target), "https://cowconsole.theideasshed.com/api/growth/accounts");
    exchanges++;
    return Response.json({ sessionToken: "a".repeat(64) });
  });
  const credential = (email: string) => new SignJWT({ email, email_verified: true, nonce: flow.nonce })
    .setProtectedHeader({alg: "RS256", kid: "fixture"}).setIssuer("https://accounts.google.com")
    .setSubject("fixture-user").setAudience("synthetic-web-client").setIssuedAt().setExpirationTime("5m").sign(keys.privateKey);
  const wrongAccount = await post("callback", cookie, { state: String(flow.state), credential: await credential("other@example.org") });
  assert.equal(wrongAccount.headers.get("location"), publicOrigin + "/login/google/?mismatch=1");
  assert.equal(cookies(wrongAccount).get("msi_sorp_session"), undefined);
  assert.equal(exchanges, 0);
  const fields = { state: String(flow.state), credential: await credential("owner@example.org") };
  assert.equal((await post("callback", cookie, fields, "https://unrelated.example")).status, 403);
  const stale = await post("callback", cookie, { ...fields, state: initialState });
  assert.equal(cookies(stale).get("msi_sorp_session"), undefined);
  assert.equal(exchanges, 0);
  const success = await post("callback", cookie, fields);
  assert.equal(exchanges, 1);
  assert.equal(success.headers.get("location"), publicOrigin + next);
  assert.equal(cookies(success).get("msi_sorp_session")?.httpOnly, true);
});
