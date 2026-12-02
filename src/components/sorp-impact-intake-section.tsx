import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { independentIdentity } from "@/lib/sorp-auth/identity";
import { isIsolatedCustomerIdentity } from "@/lib/customer-isolation";
import { charityBridgeConfigured } from "@/lib/impact-review/mid/review-bridge";
import { SorpImpactIntake } from "./sorp-impact-intake";

/** Keep the current working entry until both bridge and identity are prepared. */
export async function SorpImpactIntakeSection({ fallback }: { fallback: ReactNode }) {
  if (!charityBridgeConfigured()) return fallback;
  const account = await independentIdentity(new Headers({ cookie: (await cookies()).toString() }));
  if (account && isIsolatedCustomerIdentity(account)) return fallback;
  return <SorpImpactIntake signedIn={!!account} />;
}
