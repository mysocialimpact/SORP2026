import { pilotProviders } from "@/lib/sorp-auth/free-provider-config";
import { socialPilotAuth } from "@/lib/sorp-auth/auth";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const fail = (status: number) => Response.json({error: "This sign-in method is not available."}, {status, headers: {"cache-control":"no-store"}});
/** Only a same-origin request, no caller-controlled redirect, scope or identity token. */
export async function POST(request: Request) {
  const url = new URL(request.url);
  const provider = url.searchParams.get("provider");
  if ((provider !== "google" && provider !== "apple") || !pilotProviders(process.env)[provider]) return fail(404);
  if (url.origin !== process.env.SORP_AUTH_BASE_URL || request.headers.get("origin") !== url.origin ||
      request.headers.get("sec-fetch-site") === "cross-site") return fail(403);
  try {
    const headers = new Headers(request.headers);
    headers.delete("content-length");
    headers.set("content-type", "application/json");
    const upstream = await socialPilotAuth().handler(new Request(new URL("/api/sorp-auth/sign-in/social",url.origin), {
      method: "POST", headers, body: JSON.stringify({ provider, callbackURL: "/get-started/pilot/",
        errorCallbackURL: "/get-started/pilot/?providerError=1", disableRedirect: true })
    }));
    if (!upstream.ok) return fail(upstream.status === 429 ? 429 : 503);
    const data = await upstream.json();
    const target = new URL(data.url);
    if (target.origin !== (provider === "google" ? "https://accounts.google.com" : "https://appleid.apple.com") ||
        !target.searchParams.get("state") || target.searchParams.get("redirect_uri") !== url.origin + "/api/sorp-auth/callback/" + provider) return fail(503);
    const outbound = new Headers({"cache-control":"private, no-store","referrer-policy":"no-referrer"});
    for (const cookie of upstream.headers.getSetCookie()) outbound.append("set-cookie", cookie);
    return Response.json({url:target.toString()}, {headers:outbound});
  } catch { return fail(503); }
}
