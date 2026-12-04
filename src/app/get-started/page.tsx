import type { Metadata } from "next";
import { cookies } from "next/headers";
import { SignupPanel } from "@/components/signup-panel";
import { platformIdentity } from "@/lib/platform/identity";
import { AccessError } from "@/lib/access-error";
import { Suspense } from "react";
import { available } from "@/lib/sorp-auth/social";
import { connection } from "next/server";
import { Onboarding } from "@/features/onboarding/onboarding";
import { ToolReturnFragment } from "@/components/tool-return-fragment";
import { previewMailEnabled } from "@/lib/sorp-auth/preview-mail";
import "@/features/onboarding/onboarding.css";
export const metadata: Metadata = {
  title: "Let’s Get Started",
  description:
    "Talk or type. We’ll help you get started with a more personal SORP 2026 experience.",
  robots: { index: false, follow: false },
};
export default async function GetStartedPage() {
  await connection();
  const cookie = (await cookies()).toString();
  let signedIn = false;
  if (cookie) {
    try {
      await platformIdentity(cookie);
      signedIn = true;
    } catch (error) {
      if (!(error instanceof AccessError && error.status === 401)) {
        return <main id="main" className="gateway-width account-page"><h1>We couldn’t check your account</h1><p>Please refresh this page to try again.</p></main>;
      }
    }
  }
  return (
    <Suspense
      fallback={
        <main id="main" className="onboarding-page">
          <p>Opening your introduction…</p>
        </main>
      }
    >
      <ToolReturnFragment />
      {signedIn ? <Onboarding /> : <SignupPanel providers={{google:available("google"),apple:available("apple")}} previewEmailSandbox={previewMailEnabled()} />}
    </Suspense>
  );
}
