import { safeDestination } from "@/lib/onboarding/state";
import { independentAuthCutover } from "@/lib/sorp-auth/switch";

export const runtime = "nodejs";
export const GET = (request: Request) => independentAuthCutover()
  ? Response.json({ error: "Google sign-in is not configured for independent SORP accounts." }, { status: 404 })
  : Response.redirect(new URL("/api/account-access/google/start/?next=" + encodeURIComponent(safeDestination(new URL(request.url).searchParams.get("next"))),request.url),303);
