"use client";
import { type FormEvent, useState } from "react";

export function FreeAccountPilot({ signedIn, note }: { signedIn: boolean; note: string }) {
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
      if (result.verify) { setMode("login"); setMessage("Look in the isolated test inbox for your verification link. Then sign in."); }
      else if (result.signedIn) window.location.assign("/get-started/pilot/");
      else throw new Error("Could not confirm the test session.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not complete account verification."); }
    finally { setBusy(false); }
  }
  return <main id="main" className="gateway gateway-width">
    <h1>{signedIn ? "Welcome to SORP 2026." : "Test a free SORP account"}</h1>
    {signedIn ? <p>You verified your email without selecting an organisation. This pilot does not grant access to existing SORP workspaces.</p> : <>
      <p>Isolated preview only. Use an @example.invalid address. This does not send real email.</p>
      <form onSubmit={submit} aria-busy={busy}>
        {mode === "signup" && <label>Name <input required name="name" minLength={2} maxLength={120} autoComplete="name" /></label>}
        <label>Email <input required name="email" type="email" autoComplete="email" maxLength={254} /></label>
        <label>Password <input required name="password" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={8} maxLength={200} /></label>
        <button disabled={busy}>{mode === "signup" ? "Verify email" : "Sign in"}</button>
      </form>
      <button disabled={busy} type="button" onClick={() => setMode(mode === "signup" ? "login" : "signup")}>{mode === "signup" ? "I already verified my email" : "Create a test account"}</button>
    </>}
    {message && <p role="status">{message}</p>}
  </main>;
}
