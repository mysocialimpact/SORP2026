import type { Metadata } from "next";
import Link from "next/link";
import { bookingServices, type BookingServiceId } from "../booking-config";
import { site } from "@/lib/site";
import { PlatformPlans } from "@/components/platform-plans";
import { HomepageContribution } from "@/components/voluntary-contribution";
import s from "./pricing.module.css";

export const metadata: Metadata = {
  title: "Pricing: free tools, software plans and human support",
  description: "See what your charity can use free now, what’s planned, and what it costs to get help from a real person.",
  ...(site.live ? { alternates: { canonical: "/pricing/" } } : {}),
};

const sessions: Record<BookingServiceId, [string, string]> = {
  free: ["Is this right for us?", "A short conversation about your next step. No documents are read beforehand."],
  readiness: ["Talk through our readiness", "We read your completed assessment and comments before the meeting, then help you prioritise the gaps."],
  wider: ["Look at our evidence too", "A prepared readiness session, plus a light pre-read of one impact report or other evidence source."],
};
const freeTools = [
  ["/are-you-sorp-ready/", "Check your readiness", "Complete the assessment and save your result."],
  ["/ask-sorp/", "Ask three questions", "Get plain-English answers with references to the official guidance."],
  ["/charity-impact-reports/", "Review one impact report", "One upload gives you three digital reviews, covering claims, impact management and design."],
  ["/social-impact-excellence/", "Explore Social Impact Excellence", "Try the introductory maturity assessment and guidance."],
] as const;

export default function Pricing() {
  return <main id="main" className={s.page}>
    <header className={s.cover}><div className={s.frame}>
      <p className={s.kicker}>SORP 2026 / Pricing</p>
      <h1>Start free.<br/><em>Get help where it counts.</em></h1>
      <p className={s.lead}>One charity can use the public beta without a card. You don’t have to subscribe, book a call or contribute to see your results.</p>
      <nav aria-label="On this pricing page" className={s.jumps}><a href="#free">Free tools ↓</a><a href="#plans">Software plans ↓</a><a href="#support">Human support ↓</a><a href="#home-support">Contribute ↓</a></nav>
    </div></header>
    <div className={s.frame}>
      <section className={s.section} id="free"><p className={s.kicker}>01 / Available now</p>
        <h2>What’s free in the public beta?</h2><p>Create a free account for one charity to keep your work and come back to it.</p>
        <div className={s.tools}>{freeTools.map(([url,name,copy])=><Link href={url} key={url}><strong>{name} <span aria-hidden="true">↗</span></strong><span>{copy}</span></Link>)}</div>
      </section>
      <section className={s.section} id="plans"><p className={s.kicker}>02 / Software</p>
        <h2>Which plan fits?</h2><p>Only the free beta is open today. These are planned monthly prices for Plus and Adviser, not subscriptions you can buy now. Final terms and usage limits will be published before launch.</p>
        <PlatformPlans />
      </section>
      <section className={s.section} id="support"><p className={s.kicker}>03 / Human support</p>
        <h2>Book a conversation, not a subscription.</h2><p>If you want a second pair of eyes, choose a one-off session with My Social Impact. Compare what’s included before choosing a time.</p>
        <div className={s.sessions}>{bookingServices.map(service=> <article key={service.id}>
          <p className={s.kicker}>{service.duration} minutes · One-off</p><strong className={s.fee}>{service.priceMinor === 0 ? "Free" : '£'+service.priceMinor/100}</strong><h3>{sessions[service.id][0]}</h3><p>{sessions[service.id][1]}</p>
          <Link href={'/are-you-sorp-ready/review/booking/?session='+service.duration}>View {service.duration}-minute session →</Link>
        </article>)}</div>
        <div className={s.extra}><div><h3>Practical implementation</h3><p>From £250 by agreement, for help putting changes into practice after your review.</p><Link href="/contact/">Discuss a project →</Link></div>
        <div><h3>Written charity impact report review</h3><p>£100 for written feedback on your impact report and a 60-minute discussion. This is separate from the readiness session. Online payment for this review is paused.</p><Link href="/charity-impact-reports/review/human/">See how to arrange the review →</Link></div></div>
        <aside className={s.director}><p className={s.kicker}>By arrangement / Ongoing human support</p><h3>My Impact Director</h3><p>Work with a person on your charity’s evidence, decisions and reporting over time. This is a scoped service, not a SORP software subscription or the free automated report review.</p><p>Indicative monthly fees start from £149 for light-touch support, £495 for ongoing support or £1,500 for embedded support. Your quote confirms the scope, fee and any applicable VAT.</p><Link href="/my-impact-director/#director-pricing">Explore My Impact Director support →</Link></aside>
      </section>
    </div>
    <HomepageContribution mission />
  </main>;
}
