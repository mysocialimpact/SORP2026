import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { createRemoteJWKSet, EncryptJWT, jwtDecrypt, SignJWT, importPKCS8 } from "jose";
import { safeDestination } from "@/lib/onboarding/state";
import { providerIdentity } from "./provider-token";
import { isIsolatedCustomerIdentity } from "@/lib/customer-isolation";
import { independentAuthCutover } from "./switch";

export const publicOrigin = "https://sorp2026.org";
export const flowCookie = "__Host-sorp-provider-flow";
export const pendingCookie = "__Host-sorp-provider-link";
export type Provider = "google" | "apple";
export type Profile = { provider: Provider; subject: string; email: string; name: string };
export const googleClient = () => process.env.SORP_GOOGLE_CLIENT_ID || "";
const appleClient = () => process.env.SORP_APPLE_CLIENT_ID || "";
export const callback = (provider: Provider) => publicOrigin + "/api/account-access/" + provider + "/callback/";
export const cookieOptions = { path:"/", secure:true, httpOnly:true, sameSite:"none" as const, maxAge:600 };
export function available(provider: Provider) {
  return !independentAuthCutover() && Boolean(process.env.SORP_PROVIDER_BROKER_KEY &&
    (provider === "google" ? googleClient() : appleClient() && (process.env.SORP_APPLE_CLIENT_SECRET || (process.env.SORP_APPLE_TEAM_ID && process.env.SORP_APPLE_KEY_ID && process.env.SORP_APPLE_PRIVATE_KEY))));
}
const googleKeys = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));
const appleKeys = createRemoteJWKSet(new URL("https://appleid.apple.com/auth/keys"));
function sealingKey() {
  const secret = process.env.SORP_PROVIDER_BROKER_KEY;
  if (!secret || secret.length < 32) throw new Error("Sign-in configuration unavailable.");
  return createHash("sha256").update("SORP browser state v1\\0").update(secret).digest();
}
export async function seal(kind: string, payload: Record<string, unknown>) {
  return new EncryptJWT(payload).setProtectedHeader({alg:"dir",enc:"A256GCM"}).setAudience(kind)
    .setIssuedAt().setExpirationTime("10m").encrypt(sealingKey());
}
export async function open(value: string | undefined, kind: string) {
  return (await jwtDecrypt(value || "",sealingKey(),{audience:kind, keyManagementAlgorithms:["dir"], contentEncryptionAlgorithms:["A256GCM"]})).payload;
}
export async function startFlow(provider: Provider, next: string | null, email?: string) {
  const nonce = randomBytes(32).toString("base64url"), state = randomBytes(32).toString("base64url");
  const cookie = await seal("flow",{provider,nonce,state,email,next:safeDestination(next,true)});
  const apple = new URL("https://appleid.apple.com/auth/authorize");
  apple.search = new URLSearchParams({client_id:appleClient(),redirect_uri:callback("apple"),response_type:"code",
    response_mode:"form_post",scope:"name email",state,nonce}).toString();
  return {cookie, location: provider === "google" ? publicOrigin + "/login/google/" : apple.href};
}
async function appleSecret() {
  if (process.env.SORP_APPLE_CLIENT_SECRET) return process.env.SORP_APPLE_CLIENT_SECRET;
  const key = await importPKCS8(process.env.SORP_APPLE_PRIVATE_KEY!.replace(/\\n/g,"\n"),"ES256");
  return new SignJWT({}).setProtectedHeader({alg:"ES256",kid:process.env.SORP_APPLE_KEY_ID})
    .setIssuer(process.env.SORP_APPLE_TEAM_ID!).setAudience("https://appleid.apple.com")
    .setSubject(appleClient()).setIssuedAt().setExpirationTime("5m").sign(key);
}
export async function verifyCallback(provider: Provider, form: FormData, flow: Awaited<ReturnType<typeof open>>) {
  if (!available(provider) || flow.provider !== provider || !flow.nonce) throw new Error("Expired sign-in.");
  let token = form.get("credential");
  if (provider === "google") {
    if (!flow.email || !flow.state || flow.state !== form.get("state")) throw new Error("Invalid Google response.");
  } else {
    if (form.get("state") !== flow.state || typeof form.get("code") !== "string") throw new Error("Invalid Apple response.");
    const response = await fetch("https://appleid.apple.com/auth/token",{method:"POST",cache:"no-store",signal:AbortSignal.timeout(10000),
      body:new URLSearchParams({grant_type:"authorization_code",code:String(form.get("code")),client_id:appleClient(),
        client_secret:await appleSecret(),redirect_uri:callback("apple")})});
    if (!response.ok) throw new Error("Apple could not complete sign-in.");
    token = (await response.json()).id_token;
  }
  if (typeof token !== "string" || token.length > 16000) throw new Error("Missing identity token.");
  return providerIdentity(provider,token,String(flow.nonce),provider === "google" ? googleClient() : appleClient(),
    provider === "google" ? googleKeys : appleKeys);
}
export async function exchange(profile: Profile, mode: "lookup" | "create" | "link", sessionToken?: string, invitationToken?: string) {
  if (!available(profile.provider)) throw new Error("Provider unavailable.");
  const response = await fetch("https://cowconsole.theideasshed.com/api/growth/accounts",{
    method:"POST",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(12000),
    headers:{authorization:"Bearer " + process.env.SORP_PROVIDER_BROKER_KEY,"content-type":"application/json"},
    body:JSON.stringify({action:"sorp-provider",...profile,mode,sessionToken,invitationToken})
  });
  const data = await response.json();
  if (!response.ok || isIsolatedCustomerIdentity(data)) throw new Error("Account sign-in could not be completed.");
  return data as {sessionToken?: string; needsAccount?: boolean; requireLink?: boolean};
}
