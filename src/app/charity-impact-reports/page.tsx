import type { Metadata } from "next";
import { impactDirectorLink } from "@/lib/impact-director-links";
import { FolderHero } from "@/components/folder-hero";
import Image from "next/image";
import Link from "next/link";
import { Arrow } from "@/components/ui";
import { site } from "@/lib/site";
import { SorpImpactIntakeSection } from "@/components/sorp-impact-intake-section";
import { charityBridgeConfigured } from "@/lib/impact-review/mid/review-bridge";
import "./reports.css";

export const metadata: Metadata = {
  title: "Charity Impact Reports | Free automated impact report review",
  description: "Get a free evidence-based review of your charity’s impact report. Explore its claims, management evidence and design with My Impact Director.",
  ...(site.live ? { alternates: { canonical: "/charity-impact-reports/" } } : {}),
};

export default function CharityImpactReportsPage() {
  const sameOrigin = charityBridgeConfigured();
  return <main id="main" className="gateway reports-page">
    <FolderHero product="charity-impact-reports" id="reports-overview" className="reports-hero">
      <div className="gateway-width reports-hero-grid">
        <div className="reports-hero-copy">
          <p className="gateway-kicker">Charity Impact Reports</p>
          <h1>Review your charity’s <span>impact report.</span></h1>
          <p className="reports-hero-lead">Upload your existing impact report and get three separate digital reviews. See which claims your evidence supports, where readers need more detail and what to improve next. Your first automated review is free.</p>
          <div className="reports-hero-actions">
            <a className="gateway-action" href={sameOrigin ? "#reports-intake" : impactDirectorLink("/review")}>Start my free review <Arrow/></a>
            <a className="reports-login-link" href={sameOrigin ? "/charity-impact-reports/workspace/" : impactDirectorLink("/reviews")}>My saved reports</a>
          </div>
          <p className="reports-hero-registration">Powered by My Impact Director. Sign in or create your free account in the review workspace.</p>
        </div>
        <div className="reports-hero-preview" aria-label="Report assessment perspectives">
          <p className="gateway-kicker">Your impact report</p><strong>Upload your report.<br/>Get three digital reviews.</strong>
          <div className="reports-preview-logos"><Image src="/assets/social-impact-claims-code-transparent.png" alt="Social Impact Claims Code" width={1078} height={1090} priority/><Image src="/assets/social-impact-excellence-transparent.png" alt="Social Impact Excellence" width={1200} height={1200} priority/><Image src="/assets/impact-design-review-transparent.png" alt="The Impact Design Review" width={1536} height={1024} sizes="(max-width: 850px) 96px, 120px"/></div>
          <p>Evidence, impact management and report design.</p>
          <a href="#free-reviews">Explore the assessments <Arrow/></a>
        </div>
      </div>
    </FolderHero>

    <section id="free-reviews" className="reports-free gateway-width" aria-labelledby="reports-free-title">
      <header className="reports-section-head">
        <p className="gateway-kicker">Your free assessments</p>
        <h2 id="reports-free-title">What you get: <span>Three digital reviews.</span></h2>
        <p>Each review looks at your report from a different angle and gives you specific findings and practical next steps.</p>
      </header>
      <div className="reports-perspectives">
        <article className="reports-perspective reports-perspective-claims" aria-labelledby="reports-claims-title">
          <div className="reports-method-brand">
            <Image src="/assets/social-impact-claims-code-transparent.png" alt="" width={1078} height={1090}/>
            <p>01 · Claims &amp; credibility</p>
          </div>
          <h3 id="reports-claims-title">Social Impact Claims Code</h3>
          <p>See which claims your report supports and where the evidence is missing, unclear or overstated.</p>
          <div className="reports-method-output">
            <h4>What you get</h4>
            <p>Scores and findings on evidence, proportion, transparency, balance and learning, with recommendations to strengthen your claims.</p>
            <p className="reports-example"><strong>Example finding</strong> The report shows how many people attended, but not what changed for them. Add follow-up evidence before claiming lasting impact.</p>
          </div>
        </article>
        <article className="reports-perspective reports-perspective-excellence" aria-labelledby="reports-excellence-title">
          <div className="reports-method-brand">
            <Image src="/assets/social-impact-excellence-transparent.png" alt="" width={1200} height={1200}/>
            <p>02 · Managing impact</p>
          </div>
          <h3 id="reports-excellence-title">Social Impact Excellence</h3>
          <p>See what your report demonstrates about how your charity understands, manages and communicates its impact.</p>
          <div className="reports-method-output">
            <h4>What you get</h4>
            <p>Findings across purpose, leadership, data, delivery and communications. This review assesses your report, not your organisation’s full maturity.</p>
            <p className="reports-example"><strong>Example finding</strong> The data is useful, but readers can’t see how it informs decisions. Show one change the team made because of the findings.</p>
          </div>
        </article>
        <article className="reports-perspective reports-perspective-design" aria-labelledby="reports-design-title">
          <div className="reports-method-brand">
            <Image src="/assets/impact-design-review-transparent.png" alt="" width={1536} height={1024} sizes="(max-width: 850px) 96px, 120px"/>
            <p>03 · Design &amp; storytelling</p>
          </div>
          <h3 id="reports-design-title">The Impact Design Review</h3>
          <p>See how the writing, layout, storytelling and visuals help readers understand your impact. Creative judgements are indicative.</p>
          <div className="reports-method-output">
            <h4>What you get</h4>
            <p>Feedback on clarity, visual hierarchy and data presentation, with practical suggestions for your next edition.</p>
            <p className="reports-example"><strong>Example finding</strong> The main outcome is buried in a chart. Lead with it in the heading and label the chart in plain English.</p>
          </div>
        </article>
      </div>
      <div id="reports-intake"><SorpImpactIntakeSection fallback={<div className="reports-upload-panel">
        <div className="reports-upload-copy"><h3>Choose your report.</h3><p>Upload a PDF up to 50 MB and 100 pages, or find a publicly available report. Confirm the document and your permission to process it before starting.</p></div>
        <div><p>Open your digital assessment to explore scores, source references and practical recommendations. Return to your saved reports at any time.</p><a className="gateway-action" href={impactDirectorLink("/review")}>Review my report for free <Arrow/></a></div>
      </div>
      } /></div>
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
