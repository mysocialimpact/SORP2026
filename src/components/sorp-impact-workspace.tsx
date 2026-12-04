"use client";

import { ReportMailboxVerification, CharityReportUpgrades, tierNames, type Offer } from "./charity-report-upgrades";
import Image from "next/image";
import styles from "./sorp-impact-intake.module.css";
import Link from "next/link";
import { signInHref } from "@/lib/account-navigation";
import { useEffect, useState } from "react";
import { sorpReviewRequest } from "@/lib/charity-report-request";

const frameworks = [
  { id: "claims", name: "Social Impact Claims Code", logo: "/assets/social-impact-claims-code-transparent.png" },
  { id: "excellence", name: "Social Impact Excellence", logo: "/assets/social-impact-excellence-transparent.png" },
  { id: "report", name: "Impact Design Review", logo: "/assets/impact-design-review-transparent.png" },
] as const;
type Framework = typeof frameworks[number]["id"];
type Sibling = { id: string; framework: Framework; status: string; has_result: boolean };
type Result = {
  overall: { percent: number; label: string } | null;
  withheld: string;
  verdict: string;
  note: string;
  priorities: { title: string; summary: string; detail: string; pages: number[] }[];
  pillars: { name: string; insight: string; insightPages: number[]; insightLimitation?: string; rating: { percent: number; label: string } | null }[];
  strengths: string[];
  opportunities: string[];
};
type ResearchPermission = {id: string; title: string; granted: boolean; previous: string; version: number};
type Citation = { page: number; quote: string };
type PurchasedReport = {
  framework: Framework; tier: "advanced" | "ultimate" | "human"; status: "preparing" | "ready" | "needs_help";
  scores?: { overall: number | null; explanation: string } | null;
  result: { summary: string; sections: { principle: string; finding: string; uncertainty: string; action: string;
    evidence: Citation[]; criteria?: { id: string; question: string; score: number | null; rationale: string; evidence: Citation[] }[] }[] } | null;
};
type Review = { id: string; title: string; framework?: Framework | "document" | null; status: string; error?: string | null; siblings: Sibling[]; result: Result | null; availablePerspectives?: ("claims" | "excellence")[]; purchases?: PurchasedReport[]; offers?: Offer[]; verified?: boolean; legacyResults?: {framework:Framework;view:Result}[]; human?: {status:string;reviewer_name:string;judgement:string|null;actions:string|null}|null; ingestion?: { id: string; status: string; error?: string } };
const url = (id: string) => `/charity-impact-reports/workspace/${encodeURIComponent(id)}/`;

export function SorpImpactWorkspace({ id, inline = false }: { id?: string; inline?: boolean }) {
  const [selection, setSelection] = useState(id);
  const [attempt, setAttempt] = useState(0);
  const [participation, setParticipation] = useState<ResearchPermission[]>();
  const Heading = inline ? "h3" : "h1";
  const refresh = () => setAttempt(n => n + 1);
  const [report, setReport] = useState<Review | null>(null);
  const [list, setList] = useState<Review[] | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let cancelled = false;
    let next: ReturnType<typeof setTimeout>;
    async function load() {
      try {
        if (selection) {
          const data = await sorpReviewRequest<Review>("review", { id: selection });
          if (cancelled) return;
          setReport(data);
          setMessage("");
          if ([data.status, data.ingestion?.status, ...data.siblings.map(job => job.status)].some(status => status === "queued" || status === "running") || data.purchases?.some(p => p.status === "preparing")) next = setTimeout(load, 4500);
        } else {
          const data = await sorpReviewRequest<{ reports: Review[] }>("list");
          if (!cancelled) setList(data.reports);
          const research = await sorpReviewRequest<{reports: ResearchPermission[]}>("research");
          if (!cancelled) setParticipation(research.reports);
        }
      } catch (error) {
        if (!cancelled) setMessage(error instanceof Error ? error.message : "Could not load your reports.");
      }
    }
    void load();
    return () => { cancelled = true; clearTimeout(next); };
  }, [selection, attempt]);

  async function start(framework: Framework) {
    if (!selection || busy) return;
    setBusy(true);
    try {
      const result = await sorpReviewRequest<{id: string}>("start", { id: selection, framework });
      if (inline) {
        setReport(null);
        setSelection(result.id);
      } else window.location.assign(url(result.id));
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not start this assessment."); }
    finally { setBusy(false); }
  }
  async function retry() {
    if (!selection || busy) return;
    setBusy(true);
    try {
      await sorpReviewRequest("retry", { id: report?.ingestion?.status === "failed" ? report.ingestion.id : selection });
      refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not retry your assessment."); }
    finally { setBusy(false); }
  }
  async function updateResearch(permission: ResearchPermission) {
    if (busy) return;
    setBusy(true);
    try {
      await sorpReviewRequest("research-consent", { id: permission.id, granted: !permission.granted, previous: permission.previous, version: permission.version });
      refresh();
      setMessage("");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not update your choice."); }
    finally { setBusy(false); }
  }
  const framework = frameworks.find(x => x.id === report?.framework);


  return <div className={styles.workspace}>
    <nav aria-label="Charity Impact Reports">{!inline && <Link href="/charity-impact-reports/#submit-a-report">← Submit a report</Link>}{id && <Link href="/charity-impact-reports/workspace/">My saved reports</Link>}<Link href="/dashboard/">My account</Link></nav>
    <Heading>{report?.title ?? (id ? "Your charity impact review" : "My saved charity reports")}</Heading>
    {message && <p role="alert">{message} <button onClick={refresh}>Check again</button> · <Link href={signInHref(selection ? url(selection) : "/charity-impact-reports/workspace/")}>Sign in again</Link></p>}
    {!id && !list && !message && <p role="status">Opening your reports…</p>}
    {!id && list?.length === 0 && <p>You don’t have any saved reports.</p>}
    {!id && !!list?.length && <ul>{list.map(item => <li key={item.id}><Link href={url(item.id)}>{item.title}</Link></li>)}</ul>}
    {!id && <><Link href="/charity-impact-reports/review/">Earlier SORP reviews and human-review requests</Link>
      <section id="research"><h2>Research participation</h2>
        <p>Choose separately for each report whether assessment scores, methodology, reporting period and broad charity characteristics can contribute to anonymised research and benchmarks. Your report text and identity stay private. Withdrawing excludes future use. Published aggregates remain available.</p>
        {participation?.map(item => <div key={item.id}><strong>{item.title}</strong>
          <p>{item.granted ? "Permission granted" : "Permission has not been given"} · Version {item.version}</p>
          <button type="button" disabled={busy} onClick={() => updateResearch(item)}>{item.granted ? "Withdraw permission" : "Allow research for this report"}</button></div>)}
      </section></>}
    {id && !report && !message && <p role="status">Opening your private review…</p>}
    {report && (report.framework === "document" || !report.framework) && <>
      {["queued", "running"].includes(report.status) && <p role="status">Preparing your report… <progress aria-label="Report processing" /></p>}
      {report.status === "failed" && <p role="alert">Your report could not be processed. <button disabled={busy} onClick={retry}>Retry saved report</button></p>}
      {report.availablePerspectives?.length ? <p>Choose a perspective for this report. Your free snapshot covers one available perspective. Paid reviews include all three.</p> : null}
      <div className={styles.perspectives}>{frameworks.map(item => {
        const matches = report.siblings.filter(row => row.framework === item.id);
        const latest = matches[0];
        return <article data-perspective={item.id} key={item.id}>
          <h2><Image src={item.logo} alt="" width={45} height={45} /> {item.name}</h2>
          {latest ? <Link href={url(latest.id)}>{latest.has_result ? "View results" : "View progress"}</Link>
            : item.id !== "report" && report.availablePerspectives?.includes(item.id) ? <button type="button" disabled={busy} onClick={() => start(item.id)}>Start {item.name}</button>
            : <Link href="/charity-impact-reports/#reports-support">Review options and support</Link>}
        </article>;
      })}</div>
    </>}
    {inline && selection && <p><Link href={url(selection)}>Open saved report</Link></p>}
    {report?.result && report.verified === false && <ReportMailboxVerification refresh={refresh}/>}
    {report && !!report.offers?.length && <CharityReportUpgrades key={report.id} id={report.id} offers={report.offers} refresh={refresh}/>}
    {report?.human && <section><h3>Human Intelligence</h3><p>{report.human.reviewer_name} · {report.human.status.replaceAll("_"," ")}</p>
      {report.human.judgement && <p>{report.human.judgement}</p>}{report.human.actions && <p>{report.human.actions}</p>}</section>}
    {report?.legacyResults?.map(({framework,view})=><section key={framework}><h3>{frameworks.find(f=>f.id===framework)?.name}</h3>
      <p>{view.verdict}</p><p>{view.overall ? view.overall.percent + "/100" : view.withheld}</p>
      {view.priorities.map((p,i)=><p key={i}><strong>{p.title}</strong> {p.detail}</p>)}</section>)}
    {report?.purchases?.map(purchase => <article className={styles.purchase} data-perspective={purchase.framework} key={purchase.tier + purchase.framework}>
      <p>{tierNames[purchase.tier]} · Private assessment</p>
      <h3>{frameworks.find(f => f.id === purchase.framework)?.name}</h3>
      {purchase.status === "ready" && purchase.result ? <>
        {purchase.scores && <p>{purchase.scores.overall === null ? "Overall score withheld" : `Overall score: ${purchase.scores.overall}/100`} · {purchase.scores.explanation}</p>}
        <p>{purchase.result.summary}</p>
        {purchase.result.sections.map(section => <details key={section.principle}><summary>{section.principle}</summary>
          <p>{section.finding}</p><p>{section.uncertainty}</p><p>{section.action}</p>
          {section.evidence.map((e, i) => <blockquote key={i}>{e.quote} <cite>PDF page {e.page}</cite></blockquote>)}
          {section.criteria?.map(c => <section key={c.id}><h4>{c.question}</h4><p>{c.score === null ? "Score withheld" : c.score} · {c.rationale}</p>
            {c.evidence.map((e, i) => <blockquote key={i}>{e.quote} <cite>PDF page {e.page}</cite></blockquote>)}
          </section>)}</details>)}
      </> : purchase.status === "needs_help" ? <Link href="/contact/">Contact us about completing this assessment</Link> : <p role="status">Preparing your paid assessment…</p>}
    </article>)}
    {report && framework && <section aria-labelledby="sorp-assessment-title">
      <h2 id="sorp-assessment-title"><Image src={framework.logo} alt="" width={45} height={45} /> {framework.name}</h2>
      {report.status === "failed" || report.ingestion?.status === "failed" ? <>
        <p role="alert">This assessment needs attention. {report.ingestion?.error || report.error}</p>
        <button type="button" disabled={busy} onClick={retry}>Retry saved assessment</button>
      </> : report.status !== "complete" ? <div role="status" aria-live="polite">
        <p>Preparing your {framework.name}.</p>
        <progress aria-label={`${framework.name} is being prepared`} />
        <p>You can return to this page while your report is processed.</p>
      </div> : report.result ? <>
        <p>{report.result.verdict}</p>
        <p>{report.result.overall ? `Overall score: ${report.result.overall.percent}/100 · ${report.result.overall.label}` : report.result.withheld}</p>
        <p>{report.result.note}</p>
        <h3>Scores and findings</h3>
        <ul>{report.result.pillars.map(section => <li key={section.name}>
          <strong>{section.name}</strong>{section.rating && ` · ${section.rating.percent}/100`}
          <p>{section.insight}</p>
          {!!section.insightPages.length && <small>Report pages: {section.insightPages.join(", ")}</small>}
          {section.insightLimitation && <p>{section.insightLimitation}</p>}
        </li>)}</ul>
        {report.result.priorities.length>0 && <h3>Recommendations</h3>}
        <ol>{report.result.priorities.map((action, index) => <li key={index}>
          <strong>{action.title}</strong><p>{action.summary}</p>
          {action.summary !== action.detail && <details><summary>Full recommendation</summary><p>{action.detail}</p></details>}
          {!!action.pages.length && <small>Report pages: {action.pages.join(", ")}</small>}
        </li>)}</ol>
        {report.result.strengths.length>0 && <h3>What works</h3>}<ul>{report.result.strengths.map((item, index) => <li key={index}>{item}</li>)}</ul>
        {report.result.opportunities.length>0 && <h3>What needs attention</h3>}<ul>{report.result.opportunities.map((item, index) => <li key={index}>{item}</li>)}</ul>
      </> : <p role="status">This assessment has no available results yet.</p>}
    </section>}
  </div>;
}
