import {randomBytes} from "node:crypto";
import {fixtureMailbox} from "@/lib/sorp-auth/free-mailbox";
import {freePilotOwner} from "@/lib/sorp-auth/free-pilot-owner";
import { z } from "zod";

import { previewMailEnabled, readPreviewVerification } from "@/lib/sorp-auth/preview-mail";
import { sorpAuth } from "@/lib/sorp-auth/auth";

import { freeAccountPilotEnabled, PILOT_WELCOME, PILOT_VERIFIED } from "@/lib/sorp-auth/get-started-pilot-paths";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const privacy = { "cache-control": "private, no-store", "referrer-policy": "no-referrer", "x-robots-tag": "noindex" };
const json = (data: unknown, status = 200, cookies: string[] = []) => {
  const headers = new Headers(privacy);
  for (const cookie of cookies) headers.append("set-cookie", cookie);
  return Response.json(data, { status, headers });
};
const fail = (error: string, status: number) => json({ error }, status);
const login = z.object({ action: z.literal("login"), email: z.email().max(254), password: z.string().min(1).max(200) }).strict();
const signup = z.object({ action: z.literal("signup"), email: z.email().max(254), password: z.string().min(8).max(200), name: z.string().trim().min(2).max(120) }).strict();

function expectedOrigin(request: Request) {
  const configured = process.env.SORP_AUTH_BASE_URL;
  return configured && new URL(configured).origin === new URL(request.url).origin
    ? new URL(configured).origin : null;
}
async function readSmallJson(request: Request) {
  if (Number(request.headers.get("content-length") || 0) > 4096) return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let bytes = 0, raw = "";
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) return JSON.parse(raw + decoder.decode());
      bytes += part.value.length;
      if (bytes > 4096) { await reader.cancel(); return null; }
      raw += decoder.decode(part.value, { stream: true });
    }
  } catch { return null; }
  finally { reader.releaseLock(); }
}

export async function POST(request: Request) {
  if (!freeAccountPilotEnabled() || !previewMailEnabled()) return fail("Sign-in is not available.", 404);
  try {
    const origin = expectedOrigin(request);
    if (!origin || request.headers.get("origin") !== origin || request.headers.get("sec-fetch-site") === "cross-site")
      return fail("Sign in from this website only.", 403);
    if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
      return fail("Unexpected sign-in request format.", 415);
    const body = await readSmallJson(request);
    if (body?.action === "fixture-inbox") {
      const cookie = "__Host-sorp_free_inbox="+randomBytes(32).toString("hex");
      const current = fixtureMailbox(request.headers.get("cookie"));
      const fixture = current || fixtureMailbox(cookie)!;
      return json({email:fixture.email},200,current ? [] : [cookie+"; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=3600"]);
    }
    const result = z.discriminatedUnion("action", [login, signup]).safeParse(body);
    if (!result.success) return fail("Check your email and password and try again.", 400);
    const { action, ...input } = result.data;
    if (action === "signup" && fixtureMailbox(request.headers.get("cookie"))?.email !== input.email.toLowerCase()) return fail("Use your own preview inbox address.",400);
    const provider = new URL(action === "login" ? "/api/sorp-auth/sign-in/email" : "/api/sorp-auth/sign-up/email", origin);
    const providerHeaders = new Headers(request.headers);
    providerHeaders.delete("content-length");
    const response = await sorpAuth().handler(new Request(provider, {
      method: "POST", headers: providerHeaders,
      body: JSON.stringify({ ...input, email: input.email.toLowerCase(), callbackURL: PILOT_VERIFIED }),
    }));
    if (response.status === 429) return fail("Too many attempts. Try again later.", 429);
    if (action === "signup") {
      if (response.status >= 500) return fail("The sign-in service is unavailable.", 503);
      // One neutral outcome for existing and newly created addresses. Never return provider account details.
      return json({ verify: true }, 202);
    }
    if (!response.ok) return fail("Could not sign in. Check your details and verify your email if needed.", response.status >= 500 ? 503 : 401);
    const details = await response.json();
    if (details.twoFactorRedirect === true)
      return fail("This account needs two-step verification. Use your existing SORP sign-in.", 403);
    const issued = response.headers.getSetCookie();
    if (!issued.length) return fail("A secure session was not created.", 401);
    const headers = new Headers(request.headers);
    const newCookies = issued.map(value => value.split(";")[0]);
    const setNames = new Set(newCookies.map(value => value.split("=")[0]));
    const retained = (headers.get("cookie") || "").split(";").map(c => c.trim()).filter(c => c && !setNames.has(c.split("=")[0]));
    headers.set("cookie", newCookies.concat(retained).join("; "));
    const account = await freePilotOwner(headers);
    if (!account) return fail("This account already uses a different SORP workspace.", 403);
    return json({ signedIn: true }, 200, issued);
  } catch { return fail("The sign-in service is unavailable.", 503); }
}

export async function GET(request: Request) {
  if (!freeAccountPilotEnabled() || !previewMailEnabled()) return fail("Sign-in is not available.", 404);
  try {
    const origin = expectedOrigin(request);
    const url = new URL(request.url);
    if (url.searchParams.get("action") === "session") {
      const account = await freePilotOwner(request.headers);
      if (!origin || !account)
        return json({ signedIn: false });
      return json({ signedIn: true });
    }
    if (origin && url.searchParams.get("action") === "fixture-inbox") {
      const mailbox = fixtureMailbox(request.headers.get("cookie"));
      if (!mailbox) return fail("No test inbox.",404);
      const link = await readPreviewVerification(mailbox.email,mailbox.key);
      return json({link:link || null});
    }
    const token = url.searchParams.get("token") || "";
    if (!origin || url.searchParams.get("action") !== "verify" || !/^[A-Za-z0-9._-]{20,4096}$/.test(token))
      return fail("This verification link is invalid or expired.", 400);
    const provider = new URL("/api/sorp-auth/verify-email", origin);
    provider.searchParams.set("token", token);
    // No visitor-selected callback, and no provider tokens or headers are returned.
    const response = await sorpAuth().handler(new Request(provider, { headers: request.headers }));
    const returnTo = new URL(response.ok ? PILOT_VERIFIED : PILOT_WELCOME + "?verificationError=1", origin);
    return new Response(null, { status: 303, headers: { ...privacy, location: returnTo.toString() } });
  } catch { return fail("This verification link could not be used.", 503); }
}
