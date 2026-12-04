"use client";

import { useEffect, useRef, useState, type DragEvent, type FormEvent } from "react";
import Link from "next/link";
import { signInHref, registrationHref } from "@/lib/account-navigation";
import { sorpReviewRequest } from "@/lib/charity-report-request";
import { SorpImpactWorkspace } from "./sorp-impact-workspace";
import styles from "./sorp-impact-intake.module.css";

type Candidate = { title: string; url: string; token: string; expires: number };
type Transfer = { id: string; file: File; chunkSize: number; completed: Set<number> };
const maxSize = 50_000_000;

export function SorpImpactIntake() {
  const [auth, setAuth] = useState<"loading" | "signed-in" | "signed-out" | "error">("loading");
  const [reportId, setReportId] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/readiness-account/", { cache: "no-store", signal: controller.signal })
      .then(async r => {
        if (r.status === 401) return "signed-out" as const;
        if (!r.ok) throw new Error();
        return (await r.json()).signedIn === true ? "signed-in" as const : "signed-out" as const;
      }).then(state => { if (!controller.signal.aborted) setAuth(state); })
      .catch(() => { if (!controller.signal.aborted) setAuth("error"); });
    return () => controller.abort();
  }, [attempt]);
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
      setFile(null);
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
    if (auth !== "signed-in" || reportId) return;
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
    if (auth !== "signed-in" || reportId) return;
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

  const destination = "/charity-impact-reports/#submit-a-report";
  return <section id="submit-a-report" aria-labelledby="charity-intake-title" className={styles.intake}>
    <h2 id="charity-intake-title">{reportId ? "Your report review." : "Choose your report."}</h2>
    {auth === "loading" && <p role="status">Checking your SORP account…</p>}
    {auth === "error" && <p role="alert">Your account could not be checked. <button onClick={() => setAttempt(n => n + 1)}>Try again</button></p>}
    {auth === "signed-out" && <><p>Sign in to upload a PDF and return to your private results.</p>
      <div className={styles.actions}><Link className="gateway-action" href={signInHref(destination)}>Sign in to review my report</Link>
      <Link href={registrationHref(destination)}>Create a SORP account</Link></div></>}
    {auth === "signed-in" && !reportId && <>
      <div className={styles.actions}>
        <button className={styles.choice} type="button" onClick={() => setSource("upload")} aria-pressed={source === "upload"} disabled={busy}>Upload a report</button>
        <button className={styles.choice} type="button" onClick={() => setSource("search")} aria-pressed={source === "search"} disabled={busy}>Find a published report</button>
        <Link href="/charity-impact-reports/workspace/">My saved reports</Link>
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
        {busy && source === "upload" && <progress value={progress || undefined} max={100} aria-label="Upload progress" />}
      </form>
    </>}
    {reportId && <><SorpImpactWorkspace id={reportId} inline />
      <button type="button" className={styles.choice} onClick={() => {
        transfer.current = null;
        setReportId(null); setFile(null); setConsent(false); setProgress(0);
        setCandidates(null); setSelected(null); setQuery(""); setError("");
      }}>Choose another report</button></>}
    {error && <p role="alert">{error} <Link href={signInHref(destination)}>Return to SORP sign-in</Link></p>}
  </section>;
}
