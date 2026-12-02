import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { FolderHero } from "@/components/folder-hero";
import { LandingAssessment } from "@/features/director/landing-assessment";
import { DirectorToolsLink } from "@/features/director/tools-link";
import { DirectorBooking } from "@/features/director/booking";
import { site } from "@/lib/site";
import s from "./director-landing.module.css";

export const metadata: Metadata = {
  title: "My Impact Director | Human-led, AI-powered impact support",
  description: "Imagine every organisation having its own Impact Director. Ongoing human-led support to turn impact evidence into better decisions, clearer reporting and action.",
  ...(site.live ? { alternates: { canonical: "/my-impact-director/" } } : {}),
};

const reports = "/charity-impact-reports/";
const contact = "mailto:marcus@mysocialimpact.org?subject=My%20Impact%20Director%20%E2%80%94%20ongoing%20support";
const support = [
  { title: "Light-touch Impact Director", price: "£149", detail: "Periodic guidance and a professional point of contact. Useful when you manage impact in-house and want someone to test your thinking." },
  { title: "Ongoing Impact Director", price: "£495", detail: "A regular working relationship to review evidence, work through decisions with your team and follow up on agreed actions." },
  { title: "Embedded / bespoke Impact Director", price: "£1,500", detail: "Closer involvement in your organisation, shaped around your priorities, stakeholders and capacity." },
];
const responsibilities = [
  { title: "Find evidence worth collecting", detail: "Agree what you want to change, check what you can already show, and choose practical ways to measure what matters." },
  { title: "Bring people into the conversation", detail: "Listen to staff and stakeholders, then help leaders and trustees weigh what the evidence means and what to do about it." },
  { title: "Follow through and report honestly", detail: "Check in on what was agreed, adjust as you learn, and help you explain what changed and where evidence is still thin." },
];

function Arrow() {
  return <span aria-hidden="true">↗</span>;
}

export default function MyImpactDirectorPage() {
  return (
    <main id="main" className={s.page}>
      <FolderHero product="my-impact-director" paper="#121212" id="director-overview" className={s.hero}>
        <div className={s.heroInner}>
          <div>
            <p className={s.eyebrow}>01 / Meet your Impact Director</p>
            <h1>MY IMPACT <span>DIRECTOR.</span></h1>
            <p className={s.signature}>Human-led. <em>AI-powered.</em> Accessible to everyone.</p>
          </div>
          <div className={s.proposition}>
            <h2>Imagine every organisation having its own <em>Impact Director.</em></h2>
            <p>Work with an impact professional who gets to know your organisation. Use AI to make sense of the evidence, then bring people together to decide what to do and follow it through.</p>
            <div className={s.actions}>
              <a className={s.primary} href="#director-conversation">Book a 10-minute chat <Arrow /></a>
              <a className={s.textLink} href="#ai-readiness">Check your AI readiness <span aria-hidden="true">↓</span></a>
              <a className={s.textLink} href="#director-pricing">Explore pricing <span aria-hidden="true">↓</span></a>
            </div>
            <p className={s.credit}>A social enterprise initiative developed by <a href="https://www.mysocialimpact.org/">My Social Impact</a>.</p>
          </div>
        </div>
      </FolderHero>

      <section className={s.readiness} id="ai-readiness" aria-labelledby="ai-readiness-title">
        <div className={s.wrap}>
          <div className={s.split}>
            <div><p className={s.eyebrow}>02 / Free AI Readiness assessment</p><h2 id="ai-readiness-title">How AI-ready is <em>your organisation?</em></h2></div>
            <div>
              <p>Answer 21 questions about the way your team uses technology, data and AI. In about eight minutes, you’ll have a personalised snapshot of what’s working, where to focus and what you could try next.</p>
              <p>Use it on your own or bring it to a conversation with your Impact Director. It’s a starting point for practical decisions, not a SORP compliance test or a requirement for working with us.</p>
            </div>
          </div>
          <div className={s.readinessAction}><LandingAssessment buttonClassName={s.primary} /></div>
        </div>
      </section>

      <section id="director-support" className={s.statement} aria-labelledby="director-service-title">
        <div className={`${s.wrap} ${s.split}`}>
          <h2 id="director-service-title">Good intelligence informs. <em>Human intelligence transforms.</em></h2>
          <p>AI can examine evidence, identify patterns, challenge claims and suggest improvements. A human director brings experience, perspective and judgement. They can ask the awkward questions, hear what people are saying and help you make decisions that fit your organisation.</p>
        </div>
      </section>

      <section className={s.wrap} aria-labelledby="director-year-title">
        <div className={s.split}>
          <div><p className={s.eyebrow}>03 / How we work with you</p><h2 id="director-year-title">Practical support <em>throughout the year.</em></h2></div>
          <div className={s.brandCard}>
            <Image src="/assets/my-impact-director-horizontal.svg" width={580} height={190} alt="My Impact Director" />
            <p>The more we know about your organisation, the more useful we can be. We can start with the next decision you need to make, not a blank template.</p>
          </div>
        </div>
        <ul className={s.steps} aria-label="Ways your Impact Director can help">
          {responsibilities.map(item => <li key={item.title}><h3>{item.title}</h3><p>{item.detail}</p></li>)}
        </ul>
      </section>

      <section id="director-pricing" className={s.pricing} aria-labelledby="director-pricing-title">
        <div className={s.wrap}>
          <div className={s.split}>
            <div><p className={s.eyebrow}>04 / Monthly support</p><h2 id="director-pricing-title">Choose how closely <em>we work together.</em></h2></div>
            <p>Indicative monthly fees in GBP. We’ll agree what support you need and confirm the scope, fee and any applicable VAT in your quote.</p>
          </div>
          <dl className={s.options} aria-label="Indicative monthly support options">
            {support.map(item => <div key={item.title}><dt>{item.title}</dt><dd>From {item.price}/month</dd><dd>{item.detail}</dd></div>)}
          </dl>
        </div>
      </section>

      <div className={`${s.wrap} ${s.conversation}`}><DirectorBooking ongoingSupport /></div>

      <section className={s.readiness} aria-labelledby="charity-reports-title">
        <div className={`${s.wrap} ${s.split}`}>
          <div>
            <p className={s.eyebrow}>Self-service tools</p>
            <h2 id="charity-reports-title">Charity Impact Reports</h2>
            <p>Looking to review a report yourself? Use the separate Charity Impact Reports tool.</p>
            <Link className={s.textLink} href={reports}>Open Charity Impact Reports <Arrow /></Link>
          </div>
        </div>
      </section>

      <section id="director-marcus" className={`${s.wrap} ${s.people}`} aria-labelledby="director-marcus-title">
        <figure>
          <Image src="/images/marcus-editorial.webp" alt="Marcus Warry" width={640} height={857} sizes="(max-width: 700px) 80vw, 340px" />
          <figcaption>Marcus Warry ACA · Co-founder, My Social Impact</figcaption>
        </figure>
        <div id="director-ambition">
          <p className={s.eyebrow}>05 / Our purpose. Our people.</p>
          <h2 id="director-marcus-title">Imagine a world where social impact was taken as seriously as <em>financial performance.</em></h2>
          <p>That’s the ambition behind My Social Impact. Marcus Warry ACA and Dr Chris Arnold develop My Impact Director together.</p>
          <div className={s.actions}>
            <a className={s.primary} href={contact}>Talk to Marcus <Arrow /></a>
            <DirectorToolsLink className={s.textLink} />
          </div>
        </div>
      </section>
    </main>
  );
}
