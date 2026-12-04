import "server-only";
import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export const actions = z.enum([
  "send-code", "confirm-code", "begin", "part", "finish", "discard", "search", "confirm",
  "list", "review", "start", "retry", "research", "research-consent", "quote", "checkout", "order", "slots",
]);
export type Action = z.infer<typeof actions>;
export type VerifiedActor = { id: string; authority: "sorp-platform" | "sorp-independent"; email: string; name: string; mailboxVerified: boolean };

/** A signed assertion is only ever sent server-to-server, never to a browser. */
export function makeReviewProof(action: Action, actor: VerifiedActor,
  bytes: Uint8Array, secret: string, now = Date.now()) {
  if (secret.length < 48) throw new Error("Charity reviews are not configured.");
  const payload = Buffer.from(JSON.stringify({
    v: 2, issuer: "sorp2026", audience: "mid-charity-review-v2", actor, action,
    nonce: randomUUID(), bodyDigest: createHash("sha256").update(bytes).digest("hex"),
    expires: Math.floor(now / 1000) + 40,
  })).toString("base64url");
  return `SORP-Review ${payload}.${createHmac("sha256", secret).update(payload).digest("hex")}`;
}
export const CHUNK_SIZE = 3_000_000;
function sharedReviewOrigin() {
  if (process.env.VERCEL_ENV === "production") return "https://www.myimpactdirector.com";
  if (!process.env.VERCEL && !process.env.VERCEL_ENV && /^http:\/\/127\.0\.0\.1:\d{1,5}$/.test(process.env.SORP_MID_REVIEW_LOCAL_ORIGIN || ""))
    return process.env.SORP_MID_REVIEW_LOCAL_ORIGIN!;
  const value = process.env.SORP_MID_REVIEW_PREVIEW_ORIGIN || "";
  // Dedicated, exact server-side deployment origin. Never accept visitor-selected hosts.
  return /^https:\/\/[a-z0-9-]+-marcuswarry\.vercel\.app$/.test(value) ? value : null;
}
export function charityBridgeConfigured() {
  return process.env.SORP_MID_REVIEW_ENABLED === "true" &&
    sharedReviewOrigin() !== null &&
    (process.env.SORP_MID_REVIEW_SERVICE_SECRET?.length ?? 0) >= 48;
}
export async function callSharedReviewEngine(action: Action, actor: VerifiedActor, payload: Uint8Array, secret: string) {
  const origin = sharedReviewOrigin();
  if (!origin) throw new Error("The isolated shared review service is not configured.");
  return fetch(new URL("/api/integrations/sorp/v2/review", origin), {
    method: "POST", body: Buffer.from(payload),
    headers: {
      authorization: makeReviewProof(action, actor, payload, secret),
      "content-type": action === "part" ? "application/octet-stream" : "application/json",
    },
    cache: "no-store", redirect: "error", signal: AbortSignal.timeout(action === "search" ? 210_000 : 45_000),
  });
}

export const mailboxCookie = "sorp_review_mailbox";
export function mailboxReceipt(token: string, email: string) {
  const key = process.env.SORP_MID_REVIEW_SERVICE_SECRET;
  if (!key || key.length < 48 || !/^[a-f0-9]{64}$/.test(token)) return null;
  return createHmac("sha256", key).update(["verified-provider-mailbox", token, email.trim().toLowerCase()].join("\0")).digest("hex");
}
export function providerVerifiedMailbox(cookie: string, email: string) {
  const pairs = cookie.split(";").map(c => c.trim());
  const token = pairs.find(c => c.startsWith("msi_sorp_session="))?.slice("msi_sorp_session=".length) || "";
  const proof = pairs.find(c => c.startsWith(mailboxCookie + "="))?.slice(mailboxCookie.length + 1) || "";
  const expected = mailboxReceipt(token, email);
  return !!expected && /^[a-f0-9]{64}$/.test(proof) && timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(proof, "hex"));
}
