import { z } from "zod";
import { independentIdentity } from "@/lib/sorp-auth/identity";
import { isIsolatedCustomerIdentity } from "@/lib/customer-isolation";
import { CHUNK_SIZE, actions, callSharedReviewEngine, charityBridgeConfigured } from "@/lib/impact-review/mid/review-bridge";

export const maxDuration = 240;
const headers = { "cache-control": "private, no-store", "x-robots-tag": "noindex" };
const rejected = (status: number, error: string) => Response.json({ error }, { status, headers });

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
  const expected = new Set(["https://sorp2026.org", "https://www.sorp2026.org",
    ...(process.env.VERCEL_ENV !== "production" ? [url.origin] : [])]);
  const requestedOrigin = request.headers.get("origin") || "";
  if (!expected.has(url.origin) || requestedOrigin !== url.origin ||
    request.headers.get("sec-fetch-site") === "cross-site") return rejected(403, "Please submit from this website.");
  const action = actions.safeParse(url.searchParams.get("action"));
  if (!action.success) return rejected(400, "Choose an available charity review action.");
  try {
    const identity = await independentIdentity(request.headers);
    if (!identity) return rejected(401, "Sign in to SORP to continue your private review.");
    if (isIsolatedCustomerIdentity(identity)) return rejected(403, "This account is not available in SORP 2026.");
    const actor = {
      id: identity.account.id, email: identity.account.email,
      name: identity.account.name.slice(0, 120),
    };
    const isPart = action.data === "part";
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
    }
    const upstream = await callSharedReviewEngine(action.data, actor, payload, process.env.SORP_MID_REVIEW_SERVICE_SECRET || "");
    const result = await upstream.json().catch(() => null);
    if (!result || upstream.status >= 500) return rejected(503, "The shared review service is not available. Please try again.");
    const retryAfter = upstream.headers.get("retry-after");
    return Response.json(result, { status: upstream.status, headers: { ...headers, ...(retryAfter && /^\d{1,7}$/.test(retryAfter) ? { "retry-after": retryAfter } : {}) } });
  } catch {
    return rejected(503, "The shared review service is not available. Please try again.");
  }
}
