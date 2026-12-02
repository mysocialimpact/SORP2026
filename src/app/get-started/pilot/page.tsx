import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { freePilotOwner } from "@/lib/sorp-auth/free-pilot-owner";
import { pilotProviders } from "@/lib/sorp-auth/free-provider-config";
import { freeAccountPilotEnabled } from "@/lib/sorp-auth/get-started-pilot-paths";
import { previewMailEnabled } from "@/lib/sorp-auth/preview-mail";

import { FreeAccountPilot } from "./pilot";

export const metadata: Metadata = { title: "Free account test | SORP 2026", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";
export default async function Pilot({ searchParams }: { searchParams: Promise<{ verified?: string; verificationError?: string; providerError?: string }> }) {
  if (!freeAccountPilotEnabled() || !previewMailEnabled()) notFound();
  const query = await searchParams;
  const owner = await freePilotOwner(new Headers({ cookie: (await cookies()).toString() }));

  return <FreeAccountPilot ownerId={owner?.id ?? null} providers={pilotProviders(process.env)} note={query.providerError ? "Could not complete provider sign-in. Try again or use email." : query.verificationError ? "That test email link could not be verified." : query.verified ? "Email verified. Sign in to continue." : ""} />;
}
