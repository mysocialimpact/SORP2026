import type { Metadata } from "next";
import { impactDirectorLink } from "@/lib/impact-director-links";
import { FolderHero } from "@/components/folder-hero";
import Image from "next/image";
import Link from "next/link";
import { Arrow } from "@/components/ui";
import { site } from "@/lib/site";
import "./reports.css";

export const metadata: Metadata = {
  title: "Charity Impact Reports | Free automated impact report review",
  description: "Get a free evidence-based review of your charity’s impact report. Explore its claims, management evidence and design with My Impact Director.",
  ...(site.live ? { alternates: { canonical: "/charity-impact-reports/" } } : {}),
};

export default function CharityImpactReportsPage() {
  return <main id="main" className="gateway reports-page">
    <FolderHero product="charity-impact-reports" id="reports-overview" className="reports-hero">
      <div className="gateway-width reports-hero-grid">
        <div className="reports-hero-copy">
          <p className="gateway-kicker">Charity Impact Reports</p>
          <h1>Review your charity’s <span>impact report.</span></h1>
          <p className="reports-hero-lead">See which claims your evidence supports, where readers need more detail and what to improve in your next report. Your first automated review is free.</p>
          <div className="reports-hero-actions">
            <a className="gateway-action" href={impactDirectorLink("/review")}>Start my free review <Arrow/></a>
            <a className="reports-login-link" href={impactDirectorLink("/reviews")}>My saved reports</a>
          </div>
          <p className="reports-hero-registration">Powered by My Impact Director. Sign in or create your free account in the review workspace.</p>
        </div>
        <div className="reports-hero-preview" aria-label="Report assessment perspectives">
          <p className="gateway-kicker">Your impact report</p><strong>One PDF.<br/>Three perspectives.</strong>
          <div className="reports-preview-logos"><Image src="/assets/social-impact-claims-code-transparent.png" alt="Social Impact Claims Code" width={1078} height={1090} priority/><Image src="/assets/social-impact-excellence-transparent.png" alt="Social Impact Excellence" width={1200} height={1200} priority/><Image src="/assets/impact-design-review.svg" alt="The Impact Design Review" width={240} height={130}/></div>
          <p>Evidence, impact management and report design.</p>
          <a href="#free-reviews">Explore the assessments <Arrow/></a>
        </div>
      </div>
    </FolderHero>

    <section id="free-reviews" className="reports-free gateway-width" aria-labelledby="reports-free-title">
      <header className="reports-section-head"><p className="gateway-kicker">Your free assessments</p><h2 id="reports-free-title">One report.<br/><span>Three perspectives.</span></h2><p>Submit your report once. Explore three complementary assessments, with evidence references and practical recommendations.</p></header>
      <div className="reports-perspectives">
        <article className="reports-perspective reports-perspective-claims">
          <div className="reports-method-brand"><Image src="/assets/social-impact-claims-code-transparent.png" alt="" width={1078} height={1090}/><p>Social Impact<br/><strong>Claims Code</strong><span>SICC · Claims &amp; credibility</span></p></div>
          <h3>Can your impact claims stand up to scrutiny?</h3>
          <p>Understand whether your claims are credible, proportionate and supported by the evidence in your report.</p>
          <ul aria-label="Social Impact Claims Code principles">{["Evidence","Proportion","Transparency","Balance","Learning"].map(p=><li key={p}>{p}</li>)}</ul>
          <p className="reports-method-output">Your review: indicative scores, specific findings and practical ways to strengthen your claims.</p>
        </article>
        <article className="reports-perspective reports-perspective-excellence">
          <div className="reports-method-brand"><Image src="/assets/social-impact-excellence-transparent.png" alt="" width={1200} height={1200}/><p>Social Impact<br/><strong>Excellence</strong><span>SIE · Managing &amp; communicating impact</span></p></div>
          <h3>What does your report show about managing impact?</h3>
          <p>See how clearly your report demonstrates the way your charity understands, manages and communicates social impact.</p>
          <ul aria-label="Social Impact Excellence pillars">{["Purpose","Leadership","Data","Delivery","Communications"].map(p=><li key={p}>{p}</li>)}</ul>
          <p className="reports-method-output">Your review: evidence across five pillars, disclosure gaps and useful next steps. It assesses your report, not your organisation’s full maturity.</p>
        </article>
      </div>
      <article className="reports-design-review"><h3>The Impact Design Review</h3><p>Explore how writing, layout, storytelling and data presentation shape the reader’s understanding of your report. Creative judgements are indicative.</p></article>
      <div className="reports-upload-panel">
        <div className="reports-upload-copy"><h3>Choose your report.</h3><p>Upload a PDF up to 50 MB and 100 pages, or find a publicly available report. Confirm the document and your permission to process it before starting.</p></div>
        <div><p>Open your digital assessment to explore scores, source references and practical recommendations. Return to your saved reports at any time.</p><a className="gateway-action" href={impactDirectorLink("/review")}>Review my report for free <Arrow/></a></div>
      </div>
      <p className="reports-free-note">The review assesses evidence in your report. It does not independently verify impact or certify SORP compliance.</p>
      <p>Looking for a review you started in SORP 2026? <Link href="/charity-impact-reports/review/">Open your earlier SORP reviews</Link>.</p>
    </section>

    <section id="reports-support" className="reports-support" aria-labelledby="reports-support-title">
      <div className="gateway-width">
        <header className="reports-section-head"><p className="gateway-kicker">AI gets you started. People take you further.</p><h2 id="reports-support-title">Expert help.<br/><span>When you need it.</span></h2><p>Talk to My Social Impact about your results, your next report or bringing an existing report to life online.</p></header>
        <div className="reports-services">
          <article><h3>Expert report review</h3><p>Discuss the evidence behind your claims and agree practical priorities with an experienced reviewer.</p><a href={impactDirectorLink("/services/expert-review")}>Explore an expert review <Arrow/></a></article>
          <article><h3>Create an impact report</h3><p>Get professional help to gather evidence, write and publish your next charity impact report.</p><a href={impactDirectorLink("/services/preparation")}>Explore report preparation <Arrow/></a></article>
          <article><h3>Digitise your report</h3><p>Turn an agreed part of your PDF into a digital experience for your readers.</p><a href={impactDirectorLink("/services/digitisation")}>Explore digital reports <Arrow/></a></article>
        </div>
        <p className="reports-support-note"><a href={impactDirectorLink("/pricing")}>View current services and pricing →</a></p>
      </div>
    </section>

    <section className="reports-audiences gateway-width" aria-label="Optional research"><article><h2>Contribute to research</h2><p>Your report stays private. After your review, you can choose whether anonymised insights contribute to cross-sector research.</p><a href={impactDirectorLink("/account/research")}>Manage research participation</a></article><article><h2>SDG 17 · Partnerships for the Goals</h2><p>My Impact Director explores how shared evidence can strengthen collaboration. Its impact page explains what is measured and how.</p><a href={impactDirectorLink("/impact#partnerships")}>Explore the research and measures</a></article></section>
    <div className="reports-official gateway-width"><p>SORP provides the reporting framework. An impact report helps tell the fuller story.</p><a href="https://www.charitysorp.org/download-a-full-sorp" target="_blank" rel="noreferrer">Read the official Charities SORP <Arrow diagonal/></a></div>
    <nav className="product-next gateway-width" aria-label="Next product"><span>Next section</span><Link href="/social-impact-excellence/">Social Impact Excellence <Arrow/></Link></nav>
  </main>;
}
