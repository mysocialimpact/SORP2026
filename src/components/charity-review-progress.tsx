"use client";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

const frameworks = [
  { id: "claims", name: "Social Impact Claims Code", logo: "/assets/social-impact-claims-code-transparent.png" },
  { id: "excellence", name: "Social Impact Excellence", logo: "/assets/social-impact-excellence-transparent.png" },
  { id: "report", name: "Impact Design Review", logo: "/assets/impact-design-review-transparent.png" },
] as const;
type Lens = typeof frameworks[number]["id"];
type Job = { id: string; framework: Lens; status: string; has_result: boolean };
type Snapshot = { status: string; siblings: Job[] };
type Request = <T>(action: string, input?: unknown) => Promise<T>;
const active = (status?: string) => status === "queued" || status === "running";
const path = (id: string) => "/charity-impact-reports/workspace/" + encodeURIComponent(id) + "/";

export function CharityReviewProgress({ reportId, request }: { reportId: string; request: Request }) {
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [errors, setErrors] = useState<Partial<Record<Lens, string>>>({});
  const [pending, setPending] = useState<Partial<Record<Lens, boolean>>>({});
  const [statusError, setStatusError] = useState("");
  const [generation, setGeneration] = useState(0);
  const refresh = useCallback(() => setGeneration(i => i + 1), []);

  const launch = useCallback(async (lens: Lens, job?: Job) => {
    setPending(state => ({ ...state, [lens]: true }));
    setErrors(state => ({ ...state, [lens]: undefined }));
    try {
      if (job?.status === "failed") await request("retry", { id: job.id });
      else await request("start", { id: reportId, framework: lens });
    } catch (e) { setErrors(state => ({ ...state, [lens]: e instanceof Error ? e.message : "Please try again." })); }
    finally { setPending(state => ({ ...state, [lens]: false })); }
  }, [reportId, request]);

  useEffect(() => {
    let disposed = false;
    async function startMissing() {
      try {
        const initial = await request<Snapshot>("review", { id: reportId });
        if (disposed) return;
        setSnapshot(initial);
        // The shared engine deduplicates the current framework/version. A
        // repeat render or page retry cannot create a second identical job.
        await Promise.all(frameworks.filter(lens => !initial.siblings.some(job => job.framework === lens.id))
          .map(lens => launch(lens.id)));
        if (!disposed) refresh();
      } catch (e) { if (!disposed) setStatusError(e instanceof Error ? e.message : "Status unavailable."); }
    }
    void startMissing();
    return () => { disposed = true; };
  }, [reportId, request, launch, refresh]);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    async function monitor() {
      try {
        const updated = await request<Snapshot>("review", { id: reportId });
        if (stopped) return;
        setSnapshot(updated);
        setStatusError("");
        if (active(updated.status) || updated.siblings.some(job => active(job.status)) ||
          frameworks.some(lens => !(updated.siblings.some(job => job.framework === lens.id) || errors[lens.id])))
          timer = setTimeout(monitor, 4500);
      } catch (e) { if (!stopped) setStatusError(e instanceof Error ? e.message : "Status unavailable."); }
    }
    void monitor();
    return () => { stopped = true; clearTimeout(timer); };
  }, [reportId, request, generation, errors]);

  return <section aria-labelledby="report-progress-heading">
    <h3 id="report-progress-heading">Your three digital assessments</h3>
    <p>Report received. You can close this page while your assessments are prepared.</p>
    {statusError && <p role="alert">{statusError} <button type="button" onClick={refresh}>Check status again</button></p>}
    {snapshot?.status === "failed" && <p role="alert">We couldn’t process this PDF. <Link href={path(reportId)}>Open the saved report for details</Link>.</p>}
    {frameworks.map(lens => {
      const job = snapshot?.siblings.find(j => j.framework === lens.id);
      const error = errors[lens.id];
      const label = job?.status === "queued" ? "Queued" : job?.status === "running" ? "In progress" : undefined;
      return <article key={lens.id}>
        <h4><Image src={lens.logo} width={40} height={40} alt="" /> {lens.name}</h4>
        {job?.has_result && job.status === "complete" ? <Link href={path(job.id)}>View digital assessment</Link>
          : label ? <div role="status"><p>{label}</p><progress aria-label={lens.name + " " + label} /></div>
          : job?.status === "failed" || error ? <div>
            <p role="alert">{error || "This assessment did not finish."}</p>
            <button type="button" disabled={pending[lens.id]} onClick={() => void launch(lens.id, job).then(refresh)}>Retry {lens.name}</button>
          </div> : <p role="status">{pending[lens.id] ? "Requesting assessment…" : job?.status === "complete" ? "Assessment finished without a result." : "Waiting for the review service"}</p>}
      </article>;
    })}
    <Link href={path(reportId)}>Open this saved report</Link>
  </section>;
}
