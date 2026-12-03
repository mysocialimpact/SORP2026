"use client";
import { useState, type FormEvent } from "react";
export function LinkAccount({provider,requireLink,email}:{provider:string;requireLink:boolean;email:string}) {
  const [error,setError] = useState(""), [busy,setBusy] = useState(false);
  const endpoint = "/api/account-access/" + provider + "/finish/";
  async function link(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget, fields = new FormData(form);
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/readiness-account/",{method:"POST",headers:{"content-type":"application/json"},
        body:JSON.stringify({action:"login", email:fields.get("email"), password:fields.get("password")})});
      if (!response.ok) throw new Error("Check your existing SORP email address and password.");
      form.querySelector<HTMLInputElement>("[name=password]")!.value = "";
      const confirmation = document.createElement("form");
      confirmation.method = "post"; confirmation.action = endpoint;
      const mode = document.createElement("input"); mode.type = "hidden"; mode.name = "mode"; mode.value = "link";
      confirmation.append(mode); document.body.append(confirmation); confirmation.submit();
    } catch (e) { setError(e instanceof Error ? e.message : "Please try again."); setBusy(false); }
  }
  return <div className="account-portal"><p>To keep your saved work, link the account you already use. Enter its email even if Apple provided a private relay address.</p>
    <form onSubmit={link}><label>SORP email<input name="email" type="email" autoComplete="username" defaultValue={email} required/></label>
      <label>SORP password<input name="password" type="password" autoComplete="current-password" required/></label>
      <button className="gateway-action" disabled={busy}>Link existing account</button></form>
    {error && <p role="alert">{error}</p>}
    {!requireLink && <form method="post" action={endpoint}><input type="hidden" name="mode" value="create"/><button className="gateway-action">Create a new SORP account</button></form>}
  </div>;
}
