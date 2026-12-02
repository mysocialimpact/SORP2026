import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { FolderHero } from "@/components/folder-hero";
import { ToolLink } from "@/components/tool-link";
import { DirectorToolsLink } from "@/features/director/tools-link";
import { DirectorBooking } from "@/features/director/booking";
import { site } from "@/lib/site";
import s from "./director-landing.module.css";

export const metadata: Metadata = {
  title: "My Impact Director | Human-led, AI-powered impact support",
  description: "Imagine every organisation having its own Impact Director. Get your first impact report reviewed for free, then explore deeper analysis or professional support.",
  ...(site.live ? { alternates: { canonical: "/my-impact-director/" } } : {}),
};

const assessment = "/my-impact-director/workspace/#assessment";
const reports = "/charity-impact-reports/";
const pricing = "https://www.myimpactdirector.com/pricing";
const contact = "mailto:marcus@mysocialimpact.org?subject=My%20Impact%20Director%20%E2%80%94%20ongoing%20support";
const reviews = [
  { title: "Social Impact Claims Code", question: "Can your impact claims stand up to scrutiny?" },
  { title: "Social Impact Excellence", question: "What does your report demonstrate about how you manage impact?" },
  { title: "The Impact Design Review", question: "Does your impact report make an impact?" },
];
const reportPrices = [
  { title: "Everyday AI", price: "Free", detail: "One introductory report per free account, reviewed from all three perspectives." },
  { title: "Advanced AI", price: "£19", detail: "A deeper look at the evidence for one framework." },
  { title: "Ultimate AI", price: "£29", detail: "More rigorous analysis of conflicting evidence and gaps for one framework." },
  { title: "Human Intelligence", price: "£149", detail: "Standard one-off consultation price, including Ultimate AI for one framework and written next steps." },
];
const support = [
  { title: "Light-touch Impact Director", price: "£149", detail: "Periodic guidance and a professional point of contact." },
  { title: "Ongoing Impact Director", price: "£495", detail: "A closer working relationship on reporting, evidence and decisions." },
  { title: "Embedded / Bespoke Impact Director", price: "£1,500", detail: "Tailored involvement in your organisation’s impact work." },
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
            <p>Upload your existing impact report for three free digital reviews. See which claims your evidence supports and what to improve next.</p>
            <div className={s.actions}>
              <Link className={s.primary} href={reports}>Try your first free review <Arrow /></Link>
              <a className={s.textLink} href="#director-pricing">Explore pricing <span aria-hidden="true">↓</span></a>
            </div>
            <p className={s.credit}>A social enterprise initiative developed by <a href="https://www.mysocialimpact.org/">My Social Impact</a>.</p>
          </div>
        </div>
      </FolderHero>

      <section className={s.wrap} id="director-first-job" aria-labelledby="director-first-job-title">
        <div className={s.split}>
          <div>
            <p className={s.eyebrow}>02 / Your Impact Director’s first job</p>
            <h2 id="director-first-job-title">Let’s review your impact report. <em>For free.</em></h2>
          </div>
          <div className={s.brandCard}>
            <Image src="/assets/my-impact-director-horizontal.svg" width={580} height={190} alt="My Impact Director" />
            <p>Upload once. Get three separate digital reviews, each with practical recommendations to help you improve.</p>
            <Link className={s.textLink} href={reports}>Open Charity Impact Reports <Arrow /></Link>
          </div>
        </div>
        <ol className={s.reviews} aria-label="Three digital reviews">
          {reviews.map((review, index) => (
            <li key={review.title}>
              <span className={s.eyebrow}>0{index + 1} / Review</span>
              <h3>{review.title}</h3>
              <p>{review.question}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="director-support" className={s.statement} aria-labelledby="director-service-title">
        <div className={`${s.wrap} ${s.split}`}>
          <h2 id="director-service-title">Good intelligence informs. <em>Human intelligence transforms.</em></h2>
          <p>AI can examine evidence, identify patterns, challenge claims and suggest improvements. People bring relationships, experience, perspective and judgement, and help turn those insights into meaningful change.</p>
        </div>
      </section>

      <section id="director-pricing" className={s.pricing} aria-labelledby="director-pricing-title">
        <div className={s.wrap}>
          <div className={s.split}>
            <div><p className={s.eyebrow}>03 / Pricing</p><h2 id="director-pricing-title">Start free. <em>Go deeper.</em></h2></div>
            <div>
              <p>Start with the evidence in your report. Choose deeper AI analysis or bring a professional into the conversation.</p>
              <a className={s.textLink} href={pricing}>See current My Impact Director pricing <Arrow /></a>
            </div>
          </div>
          <div className={s.priceGroups}>
            <div>
              <h3>Report reviews and consultations</h3>
              <p>One-off prices. Check current booking, availability and any founding offers on the live pricing page.</p>
              <dl aria-label="One-off report and consultation prices">
                {reportPrices.map(item => <div key={item.title}><dt>{item.title}</dt><dd>{item.price}</dd><dd>{item.detail}</dd></div>)}
              </dl>
              <p className={s.note}>Planned founding rates for Advanced AI and Ultimate AI aren’t available yet.</p>
            </div>
            <div>
              <h3>Ongoing human-led support</h3>
              <p>Indicative monthly fees in GBP. We confirm scope and any applicable VAT in your quote.</p>
              <dl aria-label="Indicative monthly support options">
                {support.map(item => <div key={item.title}><dt>{item.title}</dt><dd>From {item.price}/month</dd><dd>{item.detail}</dd></div>)}
              </dl>
              <a className={s.textLink} href="https://www.myimpactdirector.com/pricing#human-support">Explore ongoing support <Arrow /></a>
            </div>
          </div>
          <div className={s.projects}>
            <div><h3>Professional report projects</h3><p>Improve or digitise an existing report from £500. Create your next impact report from £1,000. Larger projects are quoted separately.</p></div>
            <a className={s.textLink} href="https://www.myimpactdirector.com/pricing#report-services">Explore report services <Arrow /></a>
          </div>
        </div>
      </section>

      <section id="assessment" className={s.readiness} aria-labelledby="ai-readiness-title">
        <div className={`${s.wrap} ${s.split}`}>
          <div><p className={s.eyebrow}>A separate free tool</p><h2 id="ai-readiness-title">How AI-ready is your organisation?</h2></div>
          <div>
            <p>Explore technology, data and AI through 21 questions and get a personalised snapshot. This is a separate tool, not a requirement for your impact report review or a test of SORP compliance.</p>
            <ToolLink className={s.textLink} href={assessment}>Check your AI readiness <Arrow /></ToolLink>
          </div>
        </div>
      </section>

      <section id="director-marcus" className={`${s.wrap} ${s.people}`} aria-labelledby="director-marcus-title">
        <figure>
          <Image src="/images/marcus-editorial.webp" alt="Marcus Warry" width={640} height={857} sizes="(max-width: 700px) 80vw, 340px" />
          <figcaption>Marcus Warry ACA · Co-founder, My Social Impact</figcaption>
        </figure>
        <div id="director-ambition">
          <p className={s.eyebrow}>04 / Our purpose. Our people.</p>
          <h2 id="director-marcus-title">Imagine a world where social impact was taken as seriously as <em>financial performance.</em></h2>
          <p>That’s the ambition behind My Social Impact. Marcus Warry ACA and Dr Chris Arnold develop My Impact Director together.</p>
          <div className={s.actions}>
            <a className={s.primary} href={contact}>Talk to Marcus <Arrow /></a>
            <DirectorToolsLink className={s.textLink} />
          </div>
        </div>
        <DirectorBooking panelOnly />
      </section>
    </main>
  );
}
