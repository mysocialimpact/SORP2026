import type { Metadata } from "next";
import { Suspense } from "react";
import { Onboarding } from "@/features/onboarding/onboarding";
import { GetStartedGateway } from "@/features/onboarding/get-started-gateway";
import { ToolReturnFragment } from "@/components/tool-return-fragment";
import { previewMailEnabled } from "@/lib/sorp-auth/preview-mail";
import "@/features/onboarding/onboarding.css";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Let’s Get Started",
  description:
    "Talk or type. We’ll help you get started with a more personal SORP 2026 experience.",
  robots: { index: false, follow: false },
};
export default function GetStartedPage() {
  return (
    <Suspense
      fallback={
        <main id="main" className="onboarding-page">
          <p>Opening your introduction…</p>
        </main>
      }
    >
      <ToolReturnFragment />
      {process.env.SORP_GET_STARTED_SIGN_IN_FIRST_ENABLED === "true" ? <GetStartedGateway previewEmailSandbox={previewMailEnabled()} /> : <Onboarding previewEmailSandbox={previewMailEnabled()} />}
    </Suspense>
  );
}
