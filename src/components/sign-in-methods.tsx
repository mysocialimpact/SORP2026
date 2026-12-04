import type { ReactNode } from "react";

export type ProviderAvailability = { google:boolean; apple:boolean };
export function SignInMethods({ next, providers, children, emailOpen = true }: {next:string;providers:ProviderAvailability;children:ReactNode;emailOpen?:boolean}) {
  return <div className="sign-in-methods">
    {(["google","apple"] as const).map(provider => {
      const label = "Continue with " + (provider === "google" ? "Google" : "Apple");
      return providers[provider]
        ? <a key={provider} className="sign-in-option" href={"/api/account-access/" + provider + "/start/?next=" + encodeURIComponent(next)}>{label}</a>
        : <button key={provider} className="sign-in-option" type="button" disabled>{label} · unavailable</button>;
    })}
    <details open={emailOpen}><summary className="sign-in-option">Continue with email</summary>{children}</details>
  </div>;
}
