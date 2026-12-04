"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { invitationTokenFromDestination, registrationHref, signInHref } from "@/lib/account-navigation";
import { safeDestination } from "@/lib/onboarding/state";
import { SignInMethods, type ProviderAvailability } from "./sign-in-methods";

async function submit(path: string, payload: object) {
  const response = await fetch(path, {method: "POST", headers: {"content-type": "application/json"}, body: JSON.stringify(payload)});
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "We couldn’t create your account. Please try again.");
  return data;
}

export function SignupPanel({ providers, previewEmailSandbox }: { providers: ProviderAvailability; previewEmailSandbox: boolean }) {
  const params = useSearchParams();
  const destination = safeDestination(params.get("next") || params.get("return") || "/are-you-sorp-ready/review/?entry=intro");
  const introduction = registrationHref(destination);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [verifyEmail, setVerifyEmail] = useState("");
  const [previewLink, setPreviewLink] = useState("");

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get("email")).trim().toLowerCase();
    setBusy(true);
    setError("");
    try {
      if (previewEmailSandbox) {
        await submit("/api/onboarding/start/", {});
        await submit("/api/onboarding/edit/", { fields: {email} });
      }
      const data = await submit("/api/readiness-account/", {
        action: "signup", name: String(fields.get("name")).trim(), email, password: fields.get("password"),
        position: "Not supplied", organisation: "", progress: {}, invitationToken: invitationTokenFromDestination(destination),
      });
      if (data.verificationRequired) {
        setVerifyEmail(email);
        if (previewEmailSandbox) setPreviewLink((await submit("/api/onboarding/preview-inbox/", {})).link);
        return;
      }
      const identity = await fetch("/api/readiness-account/", {cache:"no-store"});
      if (!identity.ok || (await identity.json()).signedIn !== true) {
        window.location.assign(signInHref(introduction));
        return;
      }
      window.location.assign(introduction);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Please try again.");
    } finally { setBusy(false); }
  }
  return <main id="main" className="gateway account-page">
    <section className="gateway-width account-page-grid">
      <div className="account-page-intro"><p className="gateway-kicker">One free SORP 2026 account</p>
        <h1>Let’s get<br/><span>started.</span></h1>
        <p>Create your account, then tell us about your charity. You can also go straight to the tool you came for.</p>
      </div>
      <div className="account-portal">
        <nav className="account-tabs" aria-label="Account action"><Link href={signInHref(destination)}>Log in</Link><span aria-current="page">Create account</span></nav>
        {verifyEmail ? <div role="status"><h2>Check your email</h2><p>Use the verification link sent to <strong>{verifyEmail}</strong>.</p>
          {previewLink && <a href={previewLink}>Open preview verification</a>}
          <Link className="gateway-action" href={signInHref(introduction)}>Log in after verifying →</Link></div> :
          <SignInMethods next={introduction} providers={providers} emailOpen={false}>
            <form onSubmit={create}>
              {previewEmailSandbox && <p>Use an address ending in @example.invalid for this private preview inbox.</p>}
              <label>Full name<input name="name" autoComplete="name" required minLength={2} maxLength={120}/></label>
              <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254}/></label>
              <label>Choose a password<input name="password" type="password" autoComplete="new-password" required minLength={10} maxLength={200} aria-describedby="signup-password-help"/></label>
              <small id="signup-password-help">Use at least 10 characters.</small>
              {error && <p className="account-error" role="alert">{error}</p>}
              <button className="gateway-action account-submit" type="submit" disabled={busy}>{busy ? "Creating your account…" : "Create my SORP account →"}</button>
            </form>
          </SignInMethods>}
      </div>
    </section>
  </main>;
}
