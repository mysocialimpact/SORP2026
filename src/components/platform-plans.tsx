import Link from "next/link";
import { platformPlans } from "@/lib/platform-pricing";
import styles from "./platform-plans.module.css";

export function PlatformPlans() {
  return <ol className={styles.plans} aria-label="Platform plans">
    {platformPlans.map(plan => <li key={plan.id} className={styles.card} data-plan={plan.id}>
      <div className={styles.top}><h3>{plan.name}</h3><span>{plan.status}</span></div>
      <p className={styles.price}>{plan.price}{"suffix" in plan && <small> {plan.suffix}</small>}</p>
      <p>{plan.intro}</p>
      <ul className={styles.highlights}>{plan.highlights.map(item => <li key={item}>{item}</li>)}</ul>
      <details><summary>What’s included<span className={styles.srOnly}> in {plan.name}</span></summary>
        <ul>{plan.details.map(item => <li key={item}>{item}</li>)}</ul>
        {plan.id === "enterprise" && <Link href="/contact/">Discuss your requirements →</Link>}
      </details>
    </li>)}
  </ol>;
}
