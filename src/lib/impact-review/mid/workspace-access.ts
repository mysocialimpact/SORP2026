import "server-only";
import { cookies } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { independentIdentity } from "@/lib/sorp-auth/identity";
import { isIsolatedCustomerIdentity } from "@/lib/customer-isolation";
import { charityBridgeConfigured } from "./review-bridge";

export async function requireCharityWorkspace(path: string) {
  if (!charityBridgeConfigured()) notFound();
  const session = await independentIdentity(new Headers({ cookie: (await cookies()).toString() }));
  if (!session) redirect(`/login/?next=${encodeURIComponent(path)}`);
  if (isIsolatedCustomerIdentity(session)) notFound();
}
