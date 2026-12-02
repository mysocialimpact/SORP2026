"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { sorpReviewRequest } from "./sorp-impact-intake";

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
type Review = { id: string; title: string; framework?: Framework | "document" | null; status: string; error?: string | null; siblings: Sibling[]; result: Result | null; stage?: number; ingestion?: { id: string; status: string; error?: string } };
const url = (id: string) => `/charity-impact-reports/workspace/${encodeURIComponent(id)}/`;

export function SorpImpactWorkspace({ id }: { id?: string }) {
  const [report, setReport] = useState<Review | null>(null);
  const [list, setList] = useState<Review[] | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let cancelled = false;
    let next: ReturnType<typeof setTimeout>;
    async function load() {
      try {
        if (id) {
          const data = await sorpReviewRequest<Review>("review", { id });
          if (cancelled) return;
          setReport(data);
          setMessage("");
          if (["queued", "running"].includes(data.status)) next = setTimeout(load, 4500);
        } else {
          const data = await sorpReviewRequest<{ reports: Review[] }>("list");
          if (!cancelled) setList(data.reports);
        }
      } catch (error) {
        if (!cancelled) setMessage(error instanceof Error ? error.message : "Could not load your reports.");
      }
    }
    void load();
    return () => { cancelled = true; clearTimeout(next); };
  }, [id]);

  async function start(framework: Framework) {
    if (!id || busy) return;
    setBusy(true);
    try {
      const result = await sorpReviewRequest<{id: string}>("start", { id, framework });
      window.location.assign(url(result.id));
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not start this assessment."); }
    finally { setBusy(false); }
  }
  async function retry() {
    if (!id || busy) return;
    setBusy(true);
    try {
      await sorpReviewRequest("retry", { id: report?.ingestion?.status === "failed" ? report.ingestion.id : id });
      window.location.reload();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not retry your assessment."); }
    finally { setBusy(false); }
  }
  const framework = frameworks.find(x => x.id === report?.framework);


  return <>
    <nav aria-label="Charity Impact Reports"><Link href="/charity-impact-reports/#submit-a-report">← Submit a report</Link>{id && <> · <Link href="/charity-impact-reports/workspace/">My saved reports</Link></>}</nav>
    <h1>{report?.title ?? (id ? "Your charity impact review" : "My saved charity reports")}</h1>
    {message && <p role="alert">{message}</p>}
    {!id && !list && !message && <p role="status">Opening your reports…</p>}
    {!id && list?.length === 0 && <p>You don’t have any saved reports.</p>}
    {!id && !!list?.length && <ul>{list.map(item => <li key={item.id}><Link href={url(item.id)}>{item.title}</Link></li>)}</ul>}
    {id && !report && !message && <p role="status">Opening your private review…</p>}
    {report && (report.framework === "document" || !report.framework) && <>
      <p>Choose an assessment. You do not need to submit your report again.</p>
      {frameworks.map(item => {
        const matches = report.siblings.filter(row => row.framework === item.id);
        const latest = matches[0];
        return <article key={item.id}>
          <h2><Image src={item.logo} alt="" width={45} height={45} /> {item.name}</h2>
          {latest ? <Link href={url(latest.id)}>{latest.has_result ? "View results" : "View progress"}</Link>
            : <button type="button" disabled={busy} onClick={() => start(item.id)}>Start assessment</button>}
        </article>;
      })}
    </>}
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
        <h3>Recommendations</h3>
        <ol>{report.result.priorities.map((action, index) => <li key={index}>
          <strong>{action.title}</strong><p>{action.summary}</p>
          {action.summary !== action.detail && <details><summary>Full recommendation</summary><p>{action.detail}</p></details>}
          {!!action.pages.length && <small>Report pages: {action.pages.join(", ")}</small>}
        </li>)}</ol>
        <h3>What works</h3><ul>{report.result.strengths.map((item, index) => <li key={index}>{item}</li>)}</ul>
        <h3>What needs attention</h3><ul>{report.result.opportunities.map((item, index) => <li key={index}>{item}</li>)}</ul>
      </> : <p role="status">This assessment has no available results yet.</p>}
    </section>}
  </>;
}
