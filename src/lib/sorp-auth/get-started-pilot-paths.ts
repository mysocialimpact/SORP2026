export const PILOT_WELCOME = "/get-started/pilot/";
export const PILOT_VERIFIED = PILOT_WELCOME + "?verified=1";
export const PILOT_VERIFY_API = "/api/get-started-pilot/?action=verify";

/** Non-production fixture only. Leave broad SORP authentication off. */
export function freeAccountPilotEnabled() {
  return process.env.VERCEL_ENV === "preview" &&
    process.env.SORP_GET_STARTED_FREE_ACCOUNT_PILOT === "true" &&
    process.env.SORP_AUTH_CUTOVER_ENABLED !== "true" && process.env.SORP_AUTH_STAGING_ENABLED !== "true";
}
