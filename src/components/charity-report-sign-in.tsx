"use client";
import { useState, type FormEvent } from "react";
import { reportSignInReturn } from "@/lib/sorp-auth/charity-review-auth-paths";

export function CharityReportSignIn({ onAuthenticated, next, notification }: { onAuthenticated?: () => void; next?: string; notification?: string }) {
  const [signup, setSignup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(notification || "");
  const [error, setError] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setStatus("");
    setError("");
    const data = new FormData(e.currentTarget);
    try {
      const response = await fetch("/api/charity-review-sign-in/", {
        method: "POST", credentials: "same-origin", cache: "no-store",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: signup ? "signup" : "login", email: data.get("email"), password: data.get("password"),
          ...(signup ? { name: data.get("name") } : {}),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not sign in.");
      if (result.verify) {
        setStatus("If registration is available for your address, look for a verification email. Then return here to sign in.");
        setSignup(false);
      } else if (result.signedIn) {
        if (onAuthenticated) onAuthenticated();
        else window.location.assign(reportSignInReturn(next));
      } else throw new Error("Could not sign in.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not sign in."); }
    finally { setBusy(false); }
  }
  return <div>
    <h2>{signup ? "Create a SORP report account" : "Sign in to your SORP report workspace"}</h2>
    <ol aria-label="Sign-in options"><li>Google <small>Not available here yet</small></li><li>Apple <small>Not available here yet</small></li><li>Email</li></ol>
    <p>Use the same verified email as My Impact Director to access reviews linked to that email.</p>
    <form onSubmit={submit} aria-busy={busy}>
      {signup && <label>Name <input name="name" autoComplete="name" required minLength={2} maxLength={120} /></label>}
      <label>Email <input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
      <label>Password <input key={signup ? "new" : "current"} name="password" type="password" autoComplete={signup ? "new-password" : "current-password"} required minLength={signup ? 8 : 1} maxLength={200} /></label>
      <button className="gateway-action" disabled={busy}>{busy ? "Please wait…" : signup ? "Verify my email" : "Sign in"}</button>
    </form>
    <button type="button" disabled={busy} onClick={() => {setSignup(!signup); setError(""); setStatus("");}}>{signup ? "I already have an account" : "Create a report account"}</button>
    {status && <p role="status">{status}</p>}
    {error && <p role="alert">{error}</p>}
  </div>;
}
