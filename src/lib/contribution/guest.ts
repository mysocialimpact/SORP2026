import { createHmac, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";

export const contributionPath = "/api/voluntary-contribution";
const leaseSeconds = 24 * 60 * 60;
const validAttempt = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const validSession = /^cs_live_[A-Za-z0-9_]{10,126}$/;
const maxClientSecretLength = 2_048;
const signing = (key: string, value: string) => createHmac("sha256", key).update("sorp-guest-contribution-v1\0").update(value).digest("base64url");
const leaseCookieName = (sid: string, key: string) => "sorp_give_" + signing(key, "name:" + sid).slice(0, 16);

type Stage = "checkout" | "status";
type Config = {
  key: string;
  origin: string;
  rate: (stage: Stage, visitorKey: string, globalKey: string) => Promise<boolean>;
  upstream: (stage: Stage, body: Record<string, unknown>) => Promise<unknown>;
  now?: () => number;
  report?: (stage: Stage, category: string) => void;
};
const isRecord = (item: unknown): item is Record<string, unknown> => typeof item === "object" && item !== null && !Array.isArray(item);
const response = (body: unknown, status = 200, headers?: HeadersInit) => {
  const all = new Headers(headers);
  all.set("cache-control", "private, no-store");
  all.set("vary", "Cookie, Origin");
  return Response.json(body, { status, headers: all });
};

async function readInput(request: Request) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") || "")) return null;
  if (!request.body || Number(request.headers.get("content-length") || "0") > 512) return null;
  const buffer = new Uint8Array(512);
  const reader = request.body.getReader();
  let size = 0;
  try {
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      if (size + part.value.length > buffer.length) {
        await reader.cancel();
        return null;
      }
      buffer.set(part.value, size);
      size += part.value.length;
    }
    const body: unknown = JSON.parse(new TextDecoder().decode(buffer.subarray(0, size)));
    return isRecord(body) ? body : null;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

function lease(sid: string, key: string, seconds: number) {
  const expires = seconds + leaseSeconds;
  const token = `${expires}.${signing(key, `lease:${sid}:${expires}`)}`;
  return `${leaseCookieName(sid, key)}=${token}; Path=${contributionPath}; HttpOnly; Secure; SameSite=Strict; Max-Age=${leaseSeconds}`;
}

function hasLease(request: Request, sid: string, key: string, now: number) {
  const name = leaseCookieName(sid, key);
  const token = request.headers.get("cookie")?.split(";").map(cookie => cookie.trim()).find(cookie => cookie.startsWith(name + "="))?.slice(name.length + 1);
  const match = token?.match(/^(\d{1,12})\.([A-Za-z0-9_-]{43})$/);
  if (!match || Number(match[1]) <= now || Number(match[1]) > now + leaseSeconds) return false;
  return timingSafeEqual(Buffer.from(match[2]), Buffer.from(signing(key, `lease:${sid}:${match[1]}`)));
}

export async function guestContribution(request: Request, stage: Stage, config: Config | null) {
  if (!config) return response({ error: "Online contributions are temporarily unavailable." }, 503);
  // Browser same-origin only, including rejecting same-site but different subdomains.
  if (request.headers.get("origin") !== config.origin || request.headers.get("sec-fetch-site") === "cross-site")
    return response({ error: "Open this website to make a voluntary contribution." }, 403);

  const body = await readInput(request);
  const now = Math.floor((config.now?.() ?? Date.now()) / 1000);
  let upstreamBody: Record<string, unknown>;
  if (stage === "checkout") {
    const amount = body?.amountMinor;
    const attempt = body?.attemptId;
    if (!body || Object.keys(body).length !== 2 || typeof amount !== "number" || !Number.isSafeInteger(amount)
      || amount < 100 || amount > 100000 || typeof attempt !== "string" || !validAttempt.test(attempt))
      return response({ error: "Choose a contribution from £1 to £1,000." }, 400);
    const ticket = signing(config.key, `attempt:${attempt.toLowerCase()}:${amount}`);
    upstreamBody = {
      paymentType: "voluntary_support",
      presentation: "embedded",
      band: null,
      amountMinor: amount,
      sessionId: `guest_${ticket}`,
      idempotencyKey: `guest-voluntary:${ticket}`,
    };
  } else {
    const id = body?.sessionId;
    if (!body || Object.keys(body).length !== 1 || typeof id !== "string" || !validSession.test(id))
      return response({ error: "Payment status is unavailable." }, 400);
    if (!hasLease(request, id, config.key, now))
      return response({ error: "Payment status is unavailable in this browser." }, 403);
    upstreamBody = { sessionId: id };
  }

  // Vercel overwrites this forwarding header at ingress. Missing/malformed
  // addresses still share a limited bucket rather than bypassing limits.
  const forwarded = request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ?? "";
  const addr = isIP(forwarded) ? forwarded.toLowerCase() : "unknown";
  const globalKey = signing(config.key, "throttle:all");
  const visitorKey = signing(config.key, `throttle:ip:${Math.floor(now / 600)}:${addr}`);
  let allowed: boolean;
  try {
    allowed = await config.rate(stage, visitorKey, globalKey);
  } catch {
    return response({ error: "Online contributions are temporarily unavailable." }, 503);
  }
  if (!allowed) return response({ error: "Too many requests. Please wait a few minutes before trying again." }, 429, { "retry-after": "600" });

  try {
    const result = await config.upstream(stage, upstreamBody);
    const reject = (reason: string): never => {
      config.report?.(stage, reason);
      throw new Error("Unexpected payment service response");
    };
    if (!isRecord(result)) return reject("upstream_payload_not_object");
    if (stage === "checkout") {
      const { id, clientSecret, presentation } = result;
      if (presentation !== "embedded") return reject(presentation === undefined ? "upstream_presentation_missing" : "upstream_presentation_not_embedded");
      if (typeof id !== "string") return reject("upstream_session_id_missing");
      if (!validSession.test(id)) return reject(id.startsWith("cs_test_") ? "upstream_test_session_on_live" : "upstream_session_id_invalid");
      if (typeof clientSecret !== "string") return reject("upstream_client_secret_missing");
      const prefix = id + "_secret_";
      if (!clientSecret.startsWith(prefix)) return reject("upstream_client_secret_session_mismatch");
      // Stripe gives its embedded SDK an opaque string, not an alphanumeric ID.
      // Preserve the existing live-session binding; bound its size and reject
      // whitespace/control characters without rewriting the provider's token.
      const suffix = clientSecret.slice(prefix.length);
      if (!suffix || clientSecret.length > maxClientSecretLength ||
        [...suffix].some(character => character.charCodeAt(0) < 33 || character.charCodeAt(0) > 126))
        return reject("upstream_client_secret_format_invalid");
      return response({ presentation, id, clientSecret }, 200, { "set-cookie": lease(id, config.key, now) });
    }
    if (result.paymentType !== "voluntary_support") return reject("upstream_status_not_voluntary");
    const status = result.status === "paid" ? "paid" : result.status === "expired" ? "expired" : "pending";
    return response({ paymentType: "voluntary_support", status });
  } catch {
    return response({ error: stage === "checkout" ? "Secure checkout could not be opened. No payment was taken." : "Payment could not be confirmed. Please check its status before trying again." }, 502);
  }
}
