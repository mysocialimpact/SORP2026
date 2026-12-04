import { mailboxCookie, mailboxReceipt } from "@/lib/impact-review/mid/review-bridge";
import { NextRequest, NextResponse } from "next/server";
import { invitationTokenFromDestination, registrationHref } from "@/lib/account-navigation";
import { safeDestination } from "@/lib/onboarding/state";
import { available, cookieOptions, exchange, flowCookie, open, pendingCookie, publicOrigin, seal, startFlow, verifyCallback, type Profile } from "@/lib/sorp-auth/social";
type Context = { params: Promise<{ provider: string; step: string }> };
function go(path: string) {
  const response = NextResponse.redirect(new URL(path,publicOrigin),303);
  response.headers.set("Cache-Control","private, no-store");
  return response;
}
function finish(token: string | undefined, next: string, verifiedEmail: string) {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) throw new Error("No session.");
  const response = go(safeDestination(next,true));
  response.cookies.set("msi_sorp_session",token,{...cookieOptions,sameSite:"lax",maxAge:30*86400});
  const receipt = mailboxReceipt(token,verifiedEmail);
  if (receipt) response.cookies.set(mailboxCookie,receipt,{...cookieOptions,path:"/api/charity-impact-workspace",sameSite:"strict",maxAge:30*86400});
  for (const key of [pendingCookie,flowCookie]) response.cookies.set(key,"",{...cookieOptions,maxAge:0});
  return response;
}
function failed(next: string) {
  const response = go("/login/?provider_error=1&return=" + encodeURIComponent(next));
  response.cookies.set(flowCookie,"",{...cookieOptions,maxAge:0});
  return response;
}
export async function GET(request: NextRequest, context: Context) {
  const {provider,step} = await context.params;
  if (step !== "start" || (provider !== "google" && provider !== "apple")) return new Response(null,{status:404});
  const next = safeDestination(request.nextUrl.searchParams.get("next"),true);
  if (!available(provider)) return failed(next);
  if (request.nextUrl.origin !== publicOrigin) return go(request.nextUrl.pathname + request.nextUrl.search);
  const flow = await startFlow(provider,next);
  const response = go(flow.location);
  response.cookies.set(flowCookie,flow.cookie,cookieOptions);
  return response;
}
export async function POST(request: NextRequest, context: Context) {
  const {provider,step} = await context.params;
  if (provider !== "google" && provider !== "apple") return new Response(null,{status:404});
  let next = "/dashboard/";
  try {
    const form = await request.formData();
    if (provider === "google" && (step === "choose" || step === "callback") && request.headers.get("origin") !== publicOrigin)
      return new Response(null,{status:403});
    if (provider === "google" && step === "choose") {
      const flow = await open(request.cookies.get(flowCookie)?.value,"flow");
      next = safeDestination(String(flow.next),true);
      if (flow.provider !== provider || flow.state !== form.get("state")) return failed(next);
      const email = String(form.get("email") ?? "").trim().toLowerCase();
      if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return go("/login/google/?invalid=1");
      const fresh = await startFlow(provider,next,email);
      const response = go(fresh.location);
      response.cookies.set(flowCookie,fresh.cookie,cookieOptions);
      return response;
    }
    if (step === "callback") {
      const flow = await open(request.cookies.get(flowCookie)?.value,"flow");
      next = safeDestination(String(flow.next),true);
      const profile = await verifyCallback(provider,form,flow);
      if (provider === "google" && profile.email !== flow.email) return go("/login/google/?mismatch=1");
      const result = await exchange(profile,"lookup");
      if (!result.needsAccount) return finish(result.sessionToken,next,profile.email);
      const response = go("/login/link/");
      response.cookies.set(flowCookie,"",{...cookieOptions,maxAge:0});
      response.cookies.set(pendingCookie,await seal("link",{profile,next,requireLink:result.requireLink}),{...cookieOptions,sameSite:"lax"});
      return response;
    }
    if (step !== "finish") return new Response(null,{status:404});
    if (request.headers.get("origin") !== publicOrigin) return new Response(null,{status:403});
    const pending = await open(request.cookies.get(pendingCookie)?.value,"link");
    const profile = pending.profile as Profile;
    next = safeDestination(String(pending.next),true);
    const mode = form.get("mode");
    if (profile.provider !== provider || (mode !== "link" && mode !== "create") || (mode === "create" && pending.requireLink)) return failed(next);
    const target = new URL(next,publicOrigin);
    const invitation = invitationTokenFromDestination(target.pathname === "/get-started/" ? safeDestination(target.searchParams.get("next")) : next);
    const result = await exchange(profile,mode,request.cookies.get("msi_sorp_session")?.value,invitation);
    if (result.needsAccount) return go("/login/link/");
    const destination = mode === "create" && target.pathname !== "/get-started/" ? registrationHref(next) : next;
    return finish(result.sessionToken,destination,profile.email);
  } catch { return failed(next); }
}
