"use client";
import { type FormEvent, useState } from "react";

import { Onboarding } from "@/features/onboarding/onboarding";
import { useRouter } from "next/navigation";
import { DirectorAssessment } from "@/features/director/assessment";
import styles from "@/features/onboarding/get-started-gateway.module.css";
export function FreeAccountPilot({ownerId,providers,note}:{ownerId:string|null;providers:{google:boolean; apple:boolean};note:string}) {
  const signedIn=!!ownerId;
  const router=useRouter();
  const [enrich,setEnrich]=useState(false);
  const [emailOpen,setEmailOpen] = useState(false);
  const [toolOpen,setToolOpen] = useState(false);
  const [inbox,setInbox]=useState("");
  const [verification,setVerification]=useState("");
  async function emailOption() {
    if(emailOpen){setEmailOpen(false);return;}
    setBusy(true);
    try {
      const res=await fetch("/api/get-started-pilot/",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"fixture-inbox"})});
      const data=await res.json(); if(!res.ok || !data.email) throw new Error();
      setInbox(data.email);setEmailOpen(true);
    } catch {setMessage("Could not open the test inbox. Please try again.");}
    finally {setBusy(false);}
  }
  async function social(provider: "google"|"apple") {
    setBusy(true);setMessage("");
    try {
      const res=await fetch("/api/get-started-pilot/provider/?provider="+provider,{method:"POST",redirect:"error"});
      const data=await res.json(); if(!res.ok || !data.url) throw new Error();
      window.location.assign(data.url);
    } catch {setBusy(false);setMessage("Could not start sign-in. Try again or use email.");}
  }
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [message, setMessage] = useState(note);
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/get-started-pilot/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({
        action: mode, email: values.get("email"), password: values.get("password"), ...(mode === "signup" ? { name: values.get("name") } : {}),
      }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not complete account verification.");
      if (result.verify) {
        setMode("login"); setMessage("Verify your test address, then sign in.");
        const mail=await fetch("/api/get-started-pilot/?action=fixture-inbox",{cache:"no-store"});
        const data=await mail.json();
        if(mail.ok && data.link) setVerification(data.link);
      }
      else if (result.signedIn) router.refresh();
      else throw new Error("Could not confirm the test session.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not complete account verification."); }
    finally { setBusy(false); }
  }
  if (signedIn && enrich) return <><button type="button" onClick={()=>setEnrich(false)}>Back to my free tool</button><Onboarding signedInEnrichment freePilotReturn /></>;
  return <main id="main" className={styles.gateway}>
    <h1>{signedIn ? "Welcome to SORP 2026." : "Let’s get started."}</h1>
    {signedIn && ownerId ? <>
      <p>You’re registered. Start with the free AI readiness assessment; you don’t need to enter your organisation first.</p>
      {!toolOpen ? <button type="button" className="onboarding-primary" onClick={()=>setToolOpen(true)}>Start my free AI readiness assessment</button>
        : <DirectorAssessment autoStart inlineOwnerId={ownerId} freePilot />}
      <details className={styles.optional}><summary>Tell us about yourself (optional)</summary><p>Tell us whether you represent or advise a charity, by conversation or by filling in the essentials.</p><button type="button" onClick={()=>setEnrich(true)}>Open my optional introduction</button></details>
    </> : <>
      <p>Sign in for free to use your tools and save your progress.</p>
      <ol aria-label="Sign-in options" className={styles.providers}>
        {(["google","apple"] as const).map(provider => providers[provider] && <li key={provider}><button type="button" disabled={busy} onClick={()=>void social(provider)}>{provider==="google" ? "Continue with Google" : "Sign in with Apple"}</button></li>)}
        <li><button type="button" disabled={busy} onClick={()=>void emailOption()} aria-expanded={emailOpen}>Continue with email</button></li>
      </ol>
      {emailOpen && <>
      <p>Isolated preview only. Use an @example.invalid address. This does not send real email.</p>
      <form onSubmit={submit} aria-busy={busy}>
        {mode === "signup" && <label>Name <input required name="name" minLength={2} maxLength={120} autoComplete="name" /></label>}
        <label>Email <input key={inbox} defaultValue={inbox} required name="email" type="email" autoComplete="email" maxLength={254} /></label>
        <label>Password <input required name="password" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={8} maxLength={200} /></label>
        <button disabled={busy}>{mode === "signup" ? "Verify email" : "Sign in"}</button>
      </form>
      <button disabled={busy} type="button" onClick={() => setMode(mode === "signup" ? "login" : "signup")}>{mode === "signup" ? "I already verified my email" : "Create a test account"}</button>
      </>}
    </>}
    {!signedIn && verification && <p><a href={verification}>Verify my isolated test email</a></p>}
    {!signedIn && message && <p role="status">{message}</p>}
  </main>;
}
