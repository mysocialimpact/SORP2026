import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import Link from "next/link";
import { CharityReportSignIn } from "@/components/charity-report-sign-in";
import { independentIdentity } from "@/lib/sorp-auth/identity";
import { isIsolatedCustomerIdentity } from "@/lib/customer-isolation";
import { charityBridgeConfigured } from "@/lib/impact-review/mid/review-bridge";
import { reportSignInReturn } from "@/lib/sorp-auth/charity-review-auth-paths";

export const metadata: Metadata = { title: "Sign in | Charity Impact Reports", robots: { index: false, follow: false }, referrer: "no-referrer" };
export default async function SignIn({ searchParams }: { searchParams: Promise<{ next?: string; verified?: string; verificationError?: string }> }) {
  if (!charityBridgeConfigured()) notFound();
  const query = await searchParams;
  const next = reportSignInReturn(query.next);
  const identity = await independentIdentity(new Headers({ cookie: (await cookies()).toString() }));
  if (identity && !isIsolatedCustomerIdentity(identity)) redirect(next);
  return <main id="main" className="gateway gateway-width">
    <Link href="/charity-impact-reports/">Back to Charity Impact Reports</Link>
    <CharityReportSignIn next={next} notification={query.verificationError ? "That email link could not be verified. Request a new one by signing in." : query.verified ? "Email verified. Sign in to continue." : ""} />
  </main>;
}
