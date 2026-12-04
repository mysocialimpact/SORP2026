import "server-only";
import { createHash, createHmac, randomUUID } from "node:crypto";
import { z } from "zod";

export const actions = z.enum([
  "begin", "part", "finish", "discard", "search", "confirm",
  "list", "review", "start", "retry", "research", "research-consent",
]);
export type Action = z.infer<typeof actions>;
export type VerifiedActor = { id: string; authority: "sorp-platform" | "sorp-independent" };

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
  return fetch(new URL("/api/integrations/sorp/v2/review/", origin), {
    method: "POST", body: Buffer.from(payload),
    headers: {
      authorization: makeReviewProof(action, actor, payload, secret),
      "content-type": action === "part" ? "application/octet-stream" : "application/json",
    },
    cache: "no-store", redirect: "error", signal: AbortSignal.timeout(action === "search" ? 210_000 : 45_000),
  });
}
