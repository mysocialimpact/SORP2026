import Link from "next/link";
import { BetaToolAction } from "./beta-tool-entry";
import { PlatformPlans } from "./platform-plans";



export function HomepagePricing() {
  return (
    <section className="homepage-pricing" id="pricing" aria-labelledby="pricing-title">
      <div className="gateway-width homepage-pricing-head">
        <div>
          <p className="gateway-kicker">One platform. A free-first model.</p>
          <h2 id="pricing-title">Powerful tools.<br /><span>Free wherever possible.</span></h2>
          <p>Free Public Beta is available now. Plus and Adviser are future options; no subscription is needed to try the beta.</p>
        </div>
        <Link className="homepage-directory-link" href="/pricing/">See full pricing and support options →</Link>
      </div>
      <div className="gateway-width"><PlatformPlans /></div>

      <div className="gateway-width">
        <div className="homepage-beta-invitation">
          <div>
            <p className="gateway-kicker">Free Public Beta · Open now</p>
            <h3>Represent a charity or advise one? Explore our available tools for one charity, save your progress and help us make the platform better.</h3>
          </div>
          <BetaToolAction href="/are-you-sorp-ready/review/" label="Open Assessment" readiness />
        </div>
      </div>

      <div className="gateway-width homepage-pricing-foot">
        <div className="homepage-human-support">
          <div><p className="gateway-kicker">Software first. Humans when useful.</p><h3>Core technology stays as accessible as we can make it.</h3></div>
          <div>
            <p>Use the software independently, then bring in human expertise only when it would genuinely help.</p>
            <ul>
              <li><strong>£0 — Self-service</strong><span>Free tools and guidance.</span></li>
              <li><Link href="/are-you-sorp-ready/review/booking?session=60"><strong>£100 — Readiness and wider evidence</strong><span>Prepared 60-minute review of your assessment and one wider evidence source.</span></Link></li>
              <li><strong>Bespoke — Projects and partnerships</strong><span>Tailored support for more substantial engagements.</span></li>
            </ul>
            <p className="homepage-smaller-charity">Smaller charity? We may be able to offer reduced rates. Just ask!</p>
            <p className="homepage-tier-note">Under SORP 2026, Tier 1 covers charities preparing accruals accounts with annual gross income up to £500,000.</p>
            <Link className="homepage-directory-link" href="/accountants-advisers/">Need specialist SORP or accounting advice? Find Accountants &amp; Advisers ↗</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
