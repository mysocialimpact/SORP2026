import { z } from "zod";
import { platformIdentity } from "@/lib/platform/identity";
import { independentAuthCutover } from "@/lib/sorp-auth/switch";
import { AccessError } from "@/lib/access-error";
import { CHUNK_SIZE, actions, providerVerifiedMailbox, callSharedReviewEngine, charityBridgeConfigured } from "@/lib/impact-review/mid/review-bridge";

export const maxDuration = 240;
const headers = { "cache-control": "private, no-store", "x-robots-tag": "noindex" };
const rejected = (status: number, error: string) => Response.json({ error }, { status, headers });

const id = z.uuid();
const report = z.strictObject({ id });
const consent = { consent: z.literal(true), qualityConsent: z.boolean() };
const empty = z.strictObject({});
const order = z.strictObject({ review: id, tier: z.enum(["advanced", "ultimate", "human"]),
  chosenPence: z.number().int().min(30).max(1000000).optional(), slot: z.iso.datetime().optional(),
  promotion: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,32}$/).optional() });
const inputs = {
  "send-code": empty, "confirm-code": z.strictObject({code:z.string().regex(/^[a-f0-9]{24}$/)}),
  quote: order, checkout: order.extend({ due: z.number().int().min(0).max(1000000) }), order: report, slots: empty,
  begin: z.strictObject({ name: z.string().min(1).max(200), size: z.number().int().min(40).max(50_000_000), consent: z.literal(true) }),
  finish: z.strictObject({ id, ...consent }),
  discard: report,
  search: z.strictObject({ organisation: z.string().trim().min(2).max(160) }),
  confirm: z.strictObject({ url: z.httpUrl().max(3000), token: z.string().length(64), expires: z.number().int(), ...consent }),
  list: empty,
  review: report,
  start: z.strictObject({ id, framework: z.enum(["claims", "excellence"]) }),
  retry: report,
  research: empty,
  "research-consent": z.strictObject({ id, granted: z.boolean(), previous: z.string().regex(/^\d{1,20}$/), version: z.number().int().positive() }),
};

async function readUpTo(request: Request, limit: number) {
  if (Number(request.headers.get("content-length") || 0) > limit) return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const next = await reader.read();
      if (next.done) break;
      size += next.value.byteLength;
      if (size > limit) {
        await reader.cancel();
        return null;
      }
      chunks.push(next.value);
    }
  } finally { reader.releaseLock(); }
  return Buffer.concat(chunks, size);
}

export async function POST(request: Request) {
  if (!charityBridgeConfigured()) return rejected(503, "The charity review workspace is not available.");
  const url = new URL(request.url);
  const hostOrigin = (request.headers.get("x-forwarded-proto") || url.protocol.slice(0, -1)) + "://" + (request.headers.get("host") || url.host);
  const expected = new Set(["https://sorp2026.org", "https://www.sorp2026.org",
    ...(process.env.VERCEL_ENV !== "production" ? [hostOrigin] : [])]);
  const requestedOrigin = request.headers.get("origin") || "";
  if (!expected.has(hostOrigin) || requestedOrigin !== hostOrigin ||
    request.headers.get("sec-fetch-site") === "cross-site") return rejected(403, "Please submit from this website.");
  const action = actions.safeParse(url.searchParams.get("action"));
  if (!action.success) return rejected(400, "Choose an available charity review action.");
  try {
    const cookie = request.headers.get("cookie") || "";
    const identity = await platformIdentity(cookie);
    const actor = { id: identity.account.id, email: identity.account.email, name: identity.account.name.slice(0,120),
      mailboxVerified: independentAuthCutover() || providerVerifiedMailbox(cookie, identity.account.email), authority: independentAuthCutover() ? "sorp-independent" as const : "sorp-platform" as const };
    const actionName = action.data;
    const isPart = actionName === "part";
    const type = request.headers.get("content-type")?.split(";")[0];
    if (type !== (isPart ? "application/octet-stream" : "application/json"))
      return rejected(415, "Unexpected charity review request format.");
    let payload = await readUpTo(request, isPart ? CHUNK_SIZE : 16000);
    if (!payload) return rejected(413, "The report part is too large or missing.");
    if (isPart) {
      const upload = z.uuid().safeParse(url.searchParams.get("id"));
      const part = url.searchParams.get("part") || "";
      if (!upload.success || !/^\d{1,2}$/.test(part) || Number(part) > 16)
        return rejected(400, "The report part is missing or invalid.");
      payload = Buffer.concat([Buffer.from(upload.data + part.padStart(2, "0"), "ascii"), payload]);
    } else {
      let value: unknown;
      try { value = JSON.parse(payload.toString("utf8")); }
      catch { return rejected(400, "Invalid report request."); }
      if (!inputs[actionName].safeParse(value).success) return rejected(400, "Invalid report request.");
    }
    const upstream = await callSharedReviewEngine(action.data, actor, payload, process.env.SORP_MID_REVIEW_SERVICE_SECRET || "");
    const result = await upstream.json().catch(() => null);
    if (!result || upstream.status >= 500) return rejected(503, "The shared review service is not available. Please try again.");
    const retryAfter = upstream.headers.get("retry-after");
    return Response.json(result, { status: upstream.status, headers: { ...headers, ...(retryAfter && /^\d{1,7}$/.test(retryAfter) ? { "retry-after": retryAfter } : {}) } });
  } catch (error) {
    if (error instanceof AccessError) return rejected(error.status, error.message);
    return rejected(503, "The shared review service is not available. Please try again.");
  }
}
