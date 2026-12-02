import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { freeAccountPilotEnabled } from "@/lib/sorp-auth/get-started-pilot-paths";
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
  if (process.env.SORP_GET_STARTED_SIGN_IN_FIRST_ENABLED === "true" && freeAccountPilotEnabled() && previewMailEnabled() && process.env.SORP_AUTH_STAGING_ENABLED !== "true") redirect("/get-started/pilot/");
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
