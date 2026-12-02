import type { Metadata } from "next";
import { impactDirectorLink } from "@/lib/impact-director-links";
import Link from "next/link";
import { ImpactReportReview } from "@/components/impact-report-review";

export const metadata: Metadata = { title: "Saved SORP impact report reviews", robots: { index: false, follow: false } };

export default function ReportReviewPage() {
  return <main id="main" className="gateway review-intake-page">
    <div className="gateway-width">
      <nav className="review-back"><Link href="/charity-impact-reports/">← Charity Impact Reports</Link></nav>
      <header className="review-intake-head"><p className="gateway-kicker">Charity Impact Reports</p><h1>Your earlier <span>SORP reviews.</span></h1><p>Open a saved assessment or finish a review you started here.</p><a className="gateway-action" href={impactDirectorLink("/review")}>Start a new review with My Impact Director →</a></header>
      <ImpactReportReview />
      <p><Link href="/charity-impact-reports/review/human/">View existing human-review uploads and requests →</Link></p>
    </div>
  </main>;
}
