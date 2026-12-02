/** Server-side configuration only. The UI receives booleans, never provider settings. */
type Env = Record<string, string | undefined>;
export type FreeProvider = "google" | "apple";
export function socialPilotConfigured(env: Env) {
  if (env.VERCEL_ENV !== "preview" || env.SORP_GET_STARTED_FREE_ACCOUNT_PILOT !== "true" ||
      env.SORP_AUTH_PREVIEW_MAIL !== "true" || env.SORP_AUTH_CUTOVER_ENABLED === "true" ||
      env.SORP_AUTH_STAGING_ENABLED === "true" || env.SORP_ISOLATED_PREVIEW === "true" ||
      !env.SORP_PILOT_OAUTH_TESTERS?.trim() || !env.SORP_AUTH_SECRET || env.SORP_AUTH_SECRET.length < 32) return false;
  try {
    const origin = new URL(env.SORP_AUTH_BASE_URL || "");
    return origin.protocol === "https:" && origin.origin === env.SORP_AUTH_BASE_URL &&
      origin.origin === env.SORP_PILOT_CALLBACK_ORIGIN && !["sorp2026.org", "www.sorp2026.org"].includes(origin.hostname) &&
      new URL(env.SORP_AUTH_DATABASE_URL || "").pathname === "/sorp_flagship_pr94";
  } catch { return false; }
}
export function pilotProviders(env: Env) {
  const ready = socialPilotConfigured(env);
  return {
    google: Boolean(ready && env.SORP_PILOT_GOOGLE_CLIENT_ID?.trim() && env.SORP_PILOT_GOOGLE_CLIENT_SECRET?.trim()),
    apple: Boolean(ready && env.SORP_PILOT_APPLE_SERVICE_ID?.trim() && env.SORP_PILOT_APPLE_CLIENT_SECRET?.trim())
  };
}
export function pilotTester(email: string, env: Env) {
  return socialPilotConfigured(env) && (env.SORP_PILOT_OAUTH_TESTERS || "").split(",").some(x =>
    x.trim().length > 0 && x.trim().toLowerCase() === email.trim().toLowerCase());
}
export function callbackFor(pathname: string): FreeProvider | null {
  return ({ "/api/sorp-auth/callback/google": "google", "/api/sorp-auth/callback/apple": "apple" } as const)[
    pathname.replace(/\/$/, "") as "/api/sorp-auth/callback/google" | "/api/sorp-auth/callback/apple"] ?? null;
}
