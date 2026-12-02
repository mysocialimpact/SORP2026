import { handleGuestContribution } from "@/lib/contribution/server";

export const runtime = "nodejs";
export const POST = (request: Request) => handleGuestContribution(request, "checkout");
