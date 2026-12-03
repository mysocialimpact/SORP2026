import type { Metadata } from "next";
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
  return (
    <Suspense
      fallback={
        <main id="main" className="onboarding-page">
          <p>Opening your introduction…</p>
        </main>
      }
    >
      <ToolReturnFragment />
      <Onboarding providers={{google:available("google"),apple:available("apple")}} previewEmailSandbox={previewMailEnabled()} />
    </Suspense>
  );
}
