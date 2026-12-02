"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type FormEvent, useEffect, useState, useSyncExternalStore } from "react";
import { safeDestination } from "@/lib/onboarding/state";
import { rememberAccountReturn } from "@/lib/account-navigation";
import { readAudience, writeAudience, subscribeAudience, serverAudience } from "@/lib/audience-preference";
import { Onboarding } from "./onboarding";
import styles from "./get-started-gateway.module.css";

type Status = "checking" | "signed-out" | "signed-in" | "unavailable";
export function GetStartedGateway({ previewEmailSandbox }: { previewEmailSandbox: boolean }) {
  const params = useSearchParams();
  const destination = safeDestination(params.get("next") || params.get("return") || "/are-you-sorp-ready/review/?entry=intro");
  const returnHere = "/get-started/?next=" + encodeURIComponent(destination);
  const audience = useSyncExternalStore(subscribeAudience, readAudience, serverAudience);
  const [status, setStatus] = useState<Status>("checking");
  const [showEmail, setShowEmail] = useState(false);
  const [registration, setRegistration] = useState(false);
  const [enrichment, setEnrichment] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/readiness-account/", { cache: "no-store", signal: controller.signal }).then(async response => {
      if (controller.signal.aborted) return;
      if (response.ok) {
        const value = await response.json();
        if (!controller.signal.aborted) setStatus(value.signedIn === true ? "signed-in" : "signed-out");
      } else if (response.status === 401) setStatus("signed-out");
      else setStatus("unavailable");
    }).catch(() => { if (!controller.signal.aborted) setStatus("unavailable"); });
    return () => controller.abort();
  }, [retry]);

  async function emailSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setMessage("");
    const values = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/readiness-account/", { method: "POST", cache: "no-store",
        headers: { "content-type": "application/json" }, body: JSON.stringify({
          action: "login", email: String(values.get("email") || "").trim().toLowerCase(), password: values.get("password"),
        }) });
      if (!response.ok) {
        const value = await response.json().catch(() => ({}));
        throw new Error(value.error || "Could not sign in. Check your details and try again.");
      }
      const session = await fetch("/api/readiness-account/", { cache: "no-store" });
      const account = await session.json().catch(() => ({}));
      if (!session.ok || account.signedIn !== true) throw new Error("Could not confirm the sign-in. Please try again.");
      setStatus("signed-in");
    } catch (reason) { setMessage(reason instanceof Error ? reason.message : "Could not sign in."); }
    finally { setBusy(false); }
  }

  if (enrichment && status === "signed-in") return <Onboarding signedInEnrichment />;
  if (registration && status === "signed-out") return <Onboarding previewEmailSandbox={previewEmailSandbox} onAccountCreated={() => { setRegistration(false); setRetry(i => i + 1); }} />;
  return <main id="main" className={styles.gateway}>
    <p className="onboarding-eyebrow">SORP 2026</p>
    {status !== "signed-in" ? <>
      <h1>Let’s get started.</h1>
      <p>One account for SORP 2026. No card required.</p>
      {status === "checking" ? <p role="status">Checking your sign-in…</p>
        : status === "unavailable" ? <><p role="alert">Couldn’t confirm your account just now.</p><button type="button" onClick={() => {setStatus("checking");setRetry(i => i + 1);}}>Try again</button></>
        : <>
          <ol aria-label="Sign-in options" className={styles.providers}>
            <li><span>Continue with Google</span><small>Not available here yet</small></li>
            <li><span>Sign in with Apple</span><small>Not available here yet</small></li>
            <li><button type="button" onClick={() => setShowEmail(!showEmail)} aria-expanded={showEmail} aria-controls="get-started-email">Continue with email</button></li>
          </ol>
          {showEmail && <section id="get-started-email" aria-label="Email account access">
            <form onSubmit={emailSignIn} aria-busy={busy}>
              <label>Email address<input required type="email" name="email" maxLength={254} autoComplete="email" /></label>
              <label>Password<input required type="password" name="password" maxLength={200} autoComplete="current-password" /></label>
              <button className="onboarding-primary" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
            </form>
            {message && <p role="alert">{message}</p>}
            <p><Link onClick={() => rememberAccountReturn(returnHere)} href={"/forgot-password/?return=" + encodeURIComponent(returnHere)}>Forgot your password?</Link></p>
            <p><button type="button" onClick={() => setRegistration(true)}>Create a SORP account</button> <small>Uses our existing account registration.</small></p>
          </section>}
        </>}
    </> : <>
      <h1>Welcome to SORP 2026.</h1>
      <p>You’re signed in and can start using the free tools.</p>
      <div className={styles.tools}>
        <Link className="onboarding-primary" href={destination}>Continue to the free tools →</Link>
        <Link href="/dashboard/">My SORP dashboard</Link>
      </div>
      <details className={styles.optional}>
        <summary>Tell us a bit about yourself (optional)</summary>
        <fieldset><legend>Which best describes you?</legend>
          <label><input type="radio" name="get-started-audience" checked={audience === "charity"} onChange={() => writeAudience("charity")} /> I represent a charity</label>
          <label><input type="radio" name="get-started-audience" checked={audience === "adviser"} onChange={() => writeAudience("adviser")} /> I advise a charity</label>
        </fieldset>
        <p>Have a conversation or fill in the essentials. You can skip either.</p>
        <button type="button" onClick={() => setEnrichment(true)}>Open the optional introduction →</button>
      </details>
    </>}
  </main>;
}
