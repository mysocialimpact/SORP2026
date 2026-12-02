import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
import { site } from "@/lib/site";
import { allProducts } from "@/lib/products";
import { impactDirectorTiers } from "@/lib/impact-director-pricing";
import { PlatformPlans } from "@/components/platform-plans";
import { Arrow } from "@/components/ui";
import { HomepageContribution } from "@/components/voluntary-contribution";
import s from "./pricing.module.css";

export const metadata: Metadata = {
  title: "Pricing: free tools, software plans and human support",
  description: "See what your charity can use free now, what’s planned, and what it costs to get help from a real person.",
  ...(site.live ? { alternates: { canonical: "/pricing/" } } : {}),
};

const freeTools: Record<string, { outcome: string; copy: string; action: string; anchor?: string }> = {
  "sorp-ready": { outcome: "Get a readiness assessment", copy: "See where your charity stands on SORP 2026 and what to do next. Save your progress and return when you like.", action: "Check your SORP readiness" },
  "ask-sorp": { outcome: "Ask 3 free questions", copy: "Get clear answers with references to the official SORP guidance, from accounting to reporting impact.", action: "Ask a SORP question" },
  "charity-impact-reports": { outcome: "Get 3 digital reviews from 1 report", copy: "Upload one impact report. Get separate reviews of your claims, how you manage impact, and the report’s design and storytelling.", action: "Review your impact report" },
  "social-impact-excellence": { outcome: "See how you manage impact", copy: "Use the introductory maturity assessment to see what you do well and where to focus next.", action: "Explore Social Impact Excellence" },
  "my-impact-director": { outcome: "Get an AI Readiness snapshot", copy: "Answer 21 questions about how your team uses technology, data and AI. See where you’re ready and what to try next.", action: "Check your AI readiness", anchor: "#ai-readiness" },
};

export default function Pricing() {
  return <main id="main" className={s.page}>
    <header className={s.cover}>
      <div className={s.frame}>
        <p className={s.eyebrow}>SORP 2026 Pricing</p>
        <h1>Start free. <span>Get help when you need it.</span></h1>
        <p className={s.lead}>Use the tools yourself or work with an Impact Director. You don’t need to subscribe, book a call or contribute to see your free results.</p>
        <nav aria-label="On this pricing page" className={s.jumps}>
          <a href="#free">Free tools <span aria-hidden="true">↓</span></a>
          <a href="#plans">Software plans <span aria-hidden="true">↓</span></a>
          <a href="#support">Human support <span aria-hidden="true">↓</span></a>
        </nav>
      </div>
    </header>
    <div className={s.frame}>
      <section className={s.section} id="free" aria-labelledby="pricing-free">
        <div className={s.sectionIntro}>
          <div><p className={s.eyebrow}>Open now · Free public beta</p><h2 id="pricing-free">Five tools. <span>Free to start.</span></h2></div>
          <p><strong>One free account for one charity. No card needed.</strong> Sign in or create an account to use the tools and keep your results in one place.</p>
        </div>
        <ul className={s.tools}>
          {allProducts.map(product => {
            const tool = freeTools[product.slug];
            if (!tool) return null;
            return <li key={product.slug} className={s.tool} style={{ "--product-accent": product.tabColour } as CSSProperties}>
              <div className={s.toolBrand}><span aria-hidden="true">{product.number}</span><h3>{product.name}</h3></div>
              <p className={s.outcome}>{tool.outcome}</p>
              <p className={s.toolCopy}>{tool.copy}</p>
              <Link className={s.toolAction} href={product.href + (tool.anchor || "")}>{tool.action} <Arrow diagonal /></Link>
              {product.slug === "sorp-ready" && <Link className={s.quietLink} href="/are-you-sorp-ready/review/booking/?session=10">Prefer to talk it through?</Link>}
            </li>;
          })}
        </ul>
      </section>
      <section className={s.section} id="plans" aria-labelledby="pricing-plans">
        <div className={s.sectionIntro}>
          <div><p className={s.eyebrow}>Self-service tools</p><h2 id="pricing-plans">Software subscriptions</h2></div>
          <p><strong>Plus and Adviser are planned, not on sale.</strong> The monthly prices below are planned rates. We’ll publish usage limits and final terms before launch. The free beta is open now.</p>
        </div>
        <PlatformPlans paidSoftwareOnly />
      </section>
      <section className={s.section} id="support" aria-labelledby="pricing-support">
        <div className={s.director}>
          <div className={s.sectionIntro}>
            <div><p className={s.eyebrow}>My Impact Director · Ongoing human support</p><h2 id="pricing-support">Work with a real Impact Director.</h2></div>
            <p>AI can help sort the evidence. Your Impact Director brings experience and judgement to help your team decide what to change and follow through.</p>
          </div>
          <ul className={s.tiers}>
            {impactDirectorTiers.map(tier => <li key={tier.id} className={s.tier}>
              <h3>{tier.shortTitle}</h3>
              <p className={s.fee}>{tier.id === "embedded" && <span>From </span>}<strong>{tier.price}</strong> <small>/ month</small></p>
              <p>{tier.detail}</p>
            </li>)}
          </ul>
          <div className={s.directorFoot}>
            <p>Indicative monthly fees in GBP for human support, separate from SORP software. We confirm scope, price and any applicable VAT in your quote.</p>
            <Link className={s.directorLink} href="/my-impact-director/#director-pricing">Explore My Impact Director support <Arrow diagonal /></Link>
          </div>
        </div>
        <p className={s.footnote}>Need something more specific? <Link href="/contact/">Ask about bespoke support</Link> or <Link href="/charity-impact-reports/review/human/">see the one-off written impact report review</Link>.</p>
      </section>
      <HomepageContribution variant="pricing" className={s.give} />
    </div>
  </main>;
}
