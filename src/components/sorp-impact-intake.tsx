"use client";

import { useCallback, useRef, useState, useSyncExternalStore, type DragEvent, type FormEvent } from "react";
import { readAudience, writeAudience, subscribeAudience, serverAudience } from "@/lib/audience-preference";
import { CharityReviewProgress } from "./charity-review-progress";
import { CharityReportSignIn } from "./charity-report-sign-in";
import styles from "./sorp-impact-intake.module.css";

type Candidate = { title: string; url: string; token: string; expires: number };
type Transfer = { id: string; file: File; chunkSize: number; completed: Set<number> };
const maxSize = 50_000_000;

export async function sorpReviewRequest<T>(action: string, input: unknown = {}, query = "", chunk?: Blob): Promise<T> {
  const response = await fetch(`/api/charity-impact-workspace?action=${encodeURIComponent(action)}${query}`, {
    method: "POST", credentials: "same-origin", cache: "no-store",
    headers: { "content-type": chunk ? "application/octet-stream" : "application/json" },
    body: chunk ?? JSON.stringify(input),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Please try again.");
  return data;
}

export function SorpImpactIntake({ signedIn }: { signedIn: boolean }) {
  const [authenticated, setAuthenticated] = useState(signedIn);
  const [reportId, setReportId] = useState<string | null>(null);
  const audience = useSyncExternalStore(subscribeAudience, readAudience, serverAudience);
  const markAuthenticated = useCallback(() => setAuthenticated(true), []);
  const input = useRef<HTMLInputElement>(null);
  const transfer = useRef<Transfer | null>(null);
  const [source, setSource] = useState<"upload" | "search">("upload");
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [consent, setConsent] = useState(false);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [candidates, setCandidates] = useState<Candidate[] | null>(null);
  const [selected, setSelected] = useState<Candidate | null>(null);

  function select(next: File | null) {
    if (!next || busy) return;
    setError("");
    if (!/\.pdf$/i.test(next.name) || (next.type && next.type !== "application/pdf") ||
      next.size < 40 || next.size > maxSize) {
      setError("Choose a PDF no larger than 50 MB.");
      if (input.current) input.current.value = "";
      return;
    }
    if (transfer.current) {
      void sorpReviewRequest("discard", { id: transfer.current.id }).catch(() => {});
      transfer.current = null;
    }
    setFile(next);
    setProgress(0);
  }

  function dropped(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    if (event.dataTransfer.files.length !== 1) {
      setError("Drop one existing report at a time.");
      return;
    }
    select(event.dataTransfer.files[0]);
  }

  async function findReports(event: FormEvent) {
    event.preventDefault();
    if (!authenticated || !audience || reportId) return;
    setBusy(true);
    setError("");
    setCandidates(null);
    setSelected(null);
    try {
      const results = await sorpReviewRequest<{ candidates: Candidate[] }>("search", { organisation: query });
      setCandidates(results.candidates);
    } catch (e) { setError(e instanceof Error ? e.message : "Search is unavailable."); }
    finally { setBusy(false); }
  }

  async function startReview(event: FormEvent) {
    event.preventDefault();
    if (!consent || busy || !(source === "upload" ? file : selected)) return;
    if (!authenticated || !audience || reportId) return;
    setBusy(true);
    setError("");
    try {
      let id: string;
      if (source === "search" && selected) {
        ({ id } = await sorpReviewRequest<{ id: string }>("confirm", {
          url: selected.url, token: selected.token, expires: selected.expires, consent: true, qualityConsent: false,
        }));
      } else if (file) {
        if (transfer.current?.file !== file) {
          const begun = await sorpReviewRequest<{ id: string; chunkSize: number }>("begin", {
            name: file.name.length > 200 ? file.name.slice(0, 196) + ".pdf" : file.name,
            size: file.size, consent: true,
          });
          if (begun.chunkSize !== 3_000_000) throw new Error("Check your connection and try again.");
          transfer.current = { ...begun, file, completed: new Set() };
        }
        const t = transfer.current;
        for (let part = 0; part * t.chunkSize < t.file.size; part++) {
          if (t.completed.has(part)) continue;
          const end = Math.min((part + 1) * t.chunkSize, t.file.size);
          await sorpReviewRequest("part", {}, `&id=${encodeURIComponent(t.id)}&part=${part}`, t.file.slice(part * t.chunkSize, end));
          t.completed.add(part);
          setProgress(Math.min(99, Math.round(end / t.file.size * 100)));
        }
        ({ id } = await sorpReviewRequest<{ id: string }>("finish", { id: t.id, consent: true, qualityConsent: false }));
        setProgress(100);
      } else return;
      setReportId(id);
    } catch (e) { setError(e instanceof Error ? e.message : "Your report could not be submitted. Please try again."); }
    finally { setBusy(false); }
  }

  if (!authenticated) return <section id="submit-a-report" className={styles.intake}><p>Sign in first to keep your report and results private.</p><CharityReportSignIn onAuthenticated={markAuthenticated} /></section>;
  return <section id="submit-a-report" aria-labelledby="charity-intake-title" className={styles.intake}>
    <h2 id="charity-intake-title">Start with your existing report</h2>
    <p>Submit it once for three digital assessments, subject to your existing free review allowance.</p>
    <fieldset>
      <legend>Your connection to the charity</legend>
      <label><input type="radio" name="report-audience" checked={audience === "charity"} onChange={() => writeAudience("charity")} /> I represent a charity</label>
      <label><input type="radio" name="report-audience" checked={audience === "adviser"} onChange={() => writeAudience("adviser")} /> I advise a charity</label>
      {audience && <p><a href="/get-started/">Have a conversation or fill in the essentials in the SORP introduction</a>.</p>}
    </fieldset>
    {audience && !reportId && <>

      <div className={styles.actions}>
        <button className={styles.choice} type="button" onClick={() => setSource("upload")} aria-pressed={source === "upload"} disabled={busy}>Upload a report</button>
        <button className={styles.choice} type="button" onClick={() => setSource("search")} aria-pressed={source === "search"} disabled={busy}>Find a published report</button>
        <a href="/charity-impact-reports/workspace/">My saved reports</a>
      </div>
      {source === "search" && <form onSubmit={findReports}>
        <label>Charity name <input required minLength={2} maxLength={160} value={query} onChange={e => setQuery(e.target.value)} /></label>
        <button disabled={busy}>Find reports</button>
        {candidates?.length === 0 && <p>No verified report was found. Try a different name or upload your report.</p>}
        {candidates?.map(candidate => <label className={styles.candidate} key={candidate.url}>
          <input type="radio" name="candidate" checked={selected?.url === candidate.url} onChange={() => setSelected(candidate)} /> {candidate.title}
        </label>)}
      </form>}
      <form onSubmit={startReview} aria-busy={busy}>
        {source === "upload" && <div className={styles.drop} onDragOver={e => {e.preventDefault(); setDragging(true);}} onDragLeave={() => setDragging(false)} onDrop={dropped} data-dragging={dragging}>
          <p>Drop your report here</p>
          <button className={styles.choice} type="button" disabled={busy} onClick={() => input.current?.click()}>Choose a file</button>
          <input type="file" accept=".pdf,application/pdf" ref={input} hidden onChange={e => select(e.target.files?.[0] ?? null)} />
          <p>PDF · Up to 50 MB and 100 pages.</p>
          {file && <p aria-live="polite">Selected: {file.name}</p>}
        </div>}
        <label><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} disabled={busy} /> I have permission to submit this report for AI review.</label>
        <button className="gateway-action" disabled={busy || !consent || !(source === "upload" ? file : selected)}>
          {busy ? "Preparing your report…" : "Continue to my assessments"}
        </button>
        {busy && progress > 0 && <progress value={progress} max={100} aria-label="Upload progress" />}
      </form>
    </>}
    {reportId && <CharityReviewProgress reportId={reportId} request={sorpReviewRequest} />}
    {error && <p role="alert">{error}</p>}
  </section>;
}
