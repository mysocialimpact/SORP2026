import type { Metadata } from "next";
import { protectFounderPage } from "@/lib/founder/auth";
import { FounderCentre } from "@/components/founder/founder-centre";
import "./founder.css";

export const metadata: Metadata = { title: "Founder Control Centre", robots: { index: false, follow: false } };

export default async function FounderPage() {
  await protectFounderPage();
  return <main id="main" className="founder-page"><section className="founder-shell founder-directory" aria-labelledby="founder-overview"><p className="founder-kicker">Founder View</p><h1 id="founder-overview">Overview</h1>
      <nav aria-label="Founder workspaces and evidence">{[
        ["Product roadmap","/founder/roadmap/"],["Marketing and growth","/founder/growth/"],
        ["Website analytics and user engagement","/founder/growth/digital/"],["Product usage","/founder/#readiness"],
        ["Social impact","/founder/roadmap/#social-impact"],["Feedback","/founder/#feedback"],
        ["Operational issues","/console/status/"],["Research console","/console/"],
        ["Release history","https://vercel.com/marcuswarry/sorp2026/deployments"]
      ].map(([label,href]) => <a key={href} href={href}>{label} →</a>)}</nav>
      <p className="founder-muted">Platform social impact has no verified outcome measure yet. The roadmap records the evidence needed.</p>
    </section><FounderCentre /></main>;
}
