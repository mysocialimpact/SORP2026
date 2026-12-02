import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { independentIdentity } from "@/lib/sorp-auth/identity";
import { freeAccountPilotEnabled } from "@/lib/sorp-auth/get-started-pilot-paths";
import { previewMailEnabled } from "@/lib/sorp-auth/preview-mail";
import { isIsolatedCustomerIdentity } from "@/lib/customer-isolation";
import { FreeAccountPilot } from "./pilot";

export const metadata: Metadata = { title: "Free account test | SORP 2026", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";
export default async function Pilot({ searchParams }: { searchParams: Promise<{ verified?: string; verificationError?: string }> }) {
  if (!freeAccountPilotEnabled() || !previewMailEnabled()) notFound();
  const query = await searchParams;
  const identity = await independentIdentity(new Headers({ cookie: (await cookies()).toString() }));
  const signedIn = !!identity && !identity.platformAccess.founder && !identity.platformAccess.memberships.length && !isIsolatedCustomerIdentity(identity);
  return <FreeAccountPilot signedIn={signedIn} note={query.verificationError ? "That test email link could not be verified." : query.verified ? "Email verified. Sign in to continue." : ""} />;
}
