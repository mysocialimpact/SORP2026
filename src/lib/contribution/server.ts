import "server-only";
import { query, transaction } from "@/lib/console/db";
import { guestContribution } from "./guest";

type Stage = "checkout" | "status";
const windowSeconds = 600;

async function rate(stage: Stage, visitorKey: string, globalKey: string) {
  const slot = Math.floor(Date.now() / 1000 / windowSeconds);
  // Per-visitor allowance is taken before global quota, so one browser cannot
  // exhaust it by hammering the same IP. Upserts stay atomic across instances.
  const limits = stage === "checkout" ? [8, 120] : [40, 650];
  const allowed = await transaction(async client => {
    for (const [i, key] of [visitorKey, globalKey].entries()) {
      const { rowCount } = await client.query(
        `INSERT INTO research_console.voluntary_rate_limit AS meter (stage, visitor_key, slot, hits)
         VALUES ($1,$2,$3,1)
         ON CONFLICT (stage, visitor_key, slot)
         DO UPDATE SET hits=meter.hits+1 WHERE meter.hits < $4 RETURNING 1`,
        [stage, key, slot, limits[i]],
      );
      if (!rowCount) return false;
    }
    return true;
  });
  if (allowed && stage === "checkout" && Math.random() < 0.05) {
    // Rotating keyed pseudonyms live only for rate limiting, not analytics.
    await query("DELETE FROM research_console.voluntary_rate_limit WHERE slot < $1", [slot - 144]).catch(() => {});
  }
  return allowed;
}

export function handleGuestContribution(request: Request, stage: Stage) {
  const key = process.env.CRON_SECRET;
  const backend = process.env.SORP_BACKEND_ORIGIN;
  // An isolated (or ordinary) Preview cannot create live Stripe sessions.
  if (process.env.VERCEL_ENV !== "production" || !key || !backend)
    return guestContribution(request, stage, null);
  let upstreamOrigin: URL;
  try {
    upstreamOrigin = new URL(backend);
    if (upstreamOrigin.protocol !== "https:" || upstreamOrigin.username || upstreamOrigin.password) throw new Error();
  } catch {
    return guestContribution(request, stage, null);
  }
  return guestContribution(request, stage, {
    key,
    origin: "https://sorp2026.org",
    rate,
    async upstream(operation, payload) {
      const url = new URL(operation === "checkout" ? "/api/sorp-payments/checkout" : "/api/sorp-payments/status", upstreamOrigin);
      const result = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json", "x-sorp-destination": "sorp2026.org" },
        body: JSON.stringify(payload),
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(15_000),
      });
      if (!result.ok) throw new Error("Existing payment service was unavailable");
      return result.json();
    },
  });
}
