import "server-only";
import { query, transaction } from "@/lib/console/db";
import { guestContribution } from "./guest";
import { contributionDatabaseFailure, contributionDatabaseFingerprint } from "./diagnostics";

type Stage = "checkout" | "status";
const windowSeconds = 600;
const lastReported = new Map<string, number>();

function report(stage: Stage, reason: string) {
  // Bound log frequency for anonymous endpoints and never include input,
  // cookies, payment URLs, database details or raw errors.
  const label = `${stage}:${reason}`;
  const now = Date.now();
  if (now - (lastReported.get(label) ?? 0) < 60_000) return false;
  lastReported.set(label, now);
  console.warn("[sorp-voluntary-contribution]", label);
  return true;
}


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
  if (process.env.VERCEL_ENV !== "production" || !key || !backend) {
    if (process.env.NEXT_PUBLIC_SITE_BUILD_ENVIRONMENT === "production") {
      report(stage, process.env.VERCEL_ENV !== "production" ? "deployment_not_production"
        : !key ? "signing_configuration_missing" : "payment_service_configuration_missing");
    }
    return guestContribution(request, stage, null);
  }
  let upstreamOrigin: URL;
  try {
    upstreamOrigin = new URL(backend);
    if (upstreamOrigin.protocol !== "https:" || upstreamOrigin.username || upstreamOrigin.password) throw new Error();
  } catch {
    report(stage, "payment_service_configuration_invalid");
    return guestContribution(request, stage, null);
  }
  return guestContribution(request, stage, {
    key,
    report,
    origin: "https://sorp2026.org",
    async rate(operation, visitorKey, globalKey) {
      const databaseUrl = process.env.CONSOLE_DATABASE_URL;
      if (!databaseUrl) {
        report(operation, "rate_database_configuration_missing");
        throw new Error("Rate database unavailable");
      }
      try {
        return await rate(operation, visitorKey, globalKey);
      } catch (cause) {
        const reason = contributionDatabaseFailure(cause);
        if (report(operation, reason) && reason === "rate_table_missing") {
          // Transaction has rolled back. Read the actual database from the
          // same configured runtime pool, rather than trusting a URL path.
          try {
            const [location] = await query<{ name: string }>("SELECT current_database() AS name");
            const token = contributionDatabaseFingerprint(databaseUrl, location?.name || "");
            report(operation, token ? `rate_database_fingerprint_${token}` : "rate_database_fingerprint_unavailable");
          } catch {
            report(operation, "rate_database_fingerprint_unavailable");
          }
        }
        throw cause;
      }
    },
    async upstream(operation, payload) {
      const url = new URL(operation === "checkout" ? "/api/sorp-payments/checkout" : "/api/sorp-payments/status", upstreamOrigin);
      let result: Response;
      try {
        result = await fetch(url, {
          method: "POST",
          headers: { "content-type": "application/json", "x-sorp-destination": "sorp2026.org" },
          body: JSON.stringify(payload),
          // Keep redirects blocked; manual makes their status observable.
          redirect: "manual",
          cache: "no-store",
          signal: AbortSignal.timeout(15_000),
        });
      } catch (cause) {
        report(operation, cause instanceof Error && cause.name === "TimeoutError" ? "upstream_timeout" : "upstream_transport");
        throw cause;
      }
      if (!result.ok) {
        report(operation, "upstream_status_" + result.status);
        throw new Error("Existing payment service was unavailable");
      }
      try {
        return await result.json();
      } catch (cause) {
        report(operation, "upstream_non_json_response");
        throw cause;
      }
    },
  });
}
