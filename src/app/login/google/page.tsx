import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { flowCookie, open, googleClient } from "@/lib/sorp-auth/social";
import { GoogleButton } from "./provider-button";

export const metadata = { title: "Continue with Google", robots: { index: false, follow: false } };

export default async function GooglePage({ searchParams }: { searchParams: Promise<{ change?: string; mismatch?: string; invalid?: string }> }) {
  const [params, jar] = await Promise.all([searchParams, cookies()]);
  const flow = await open(jar.get(flowCookie)?.value, "flow").catch(() => null);
  if (flow?.provider !== "google") redirect("/login/?provider_error=1");
  const chosen = typeof flow.email === "string" ? flow.email : "";
  return <main id="main" className="gateway gateway-width account-page"><div className="account-portal">
    <h1>Continue with Google</h1>
    {params.mismatch && <p role="alert">Google returned a different email address. Choose the Google account you want to use with SORP.</p>}
    {params.invalid && <p role="alert">Enter a valid Google email address.</p>}
    {!chosen || params.change || params.mismatch || params.invalid ? (
      <form method="post" action="/api/account-access/google/choose/">
        <label>Which Google email would you like to use?<input name="email" type="email" autoComplete="email" required maxLength={254} defaultValue={chosen}/></label>
        <input type="hidden" name="state" value={String(flow.state)}/>
        <button className="gateway-action" type="submit">Use this email</button>
      </form>
    ) : <>
      <p>Continue as <strong>{chosen}</strong>. <a href="/login/google/?change=1">Change email</a></p>
      <GoogleButton clientId={googleClient()} nonce={String(flow.nonce)} email={chosen} state={String(flow.state)}/>
    </>}
    <p><a href={"/login/?return=" + encodeURIComponent(String(flow.next))}>Use another sign-in method</a></p>
  </div></main>;
}
