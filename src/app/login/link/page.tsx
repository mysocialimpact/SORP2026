import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { open, pendingCookie, type Profile } from "@/lib/sorp-auth/social";
import { LinkAccount } from "./link-account";
export const metadata = {title:"Connect your sign-in",robots:{index:false,follow:false}};
export default async function LinkPage() {
  const pending = await open((await cookies()).get(pendingCookie)?.value,"link").catch(() => null);
  if (!pending) redirect("/login/?provider_error=1");
  const profile = pending.profile as Profile;
  return <main id="main" className="gateway account-page gateway-width"><h1>Connect your sign-in</h1>
    <p>{profile.provider === "google" ? "Google" : "Apple"} verified {profile.email}.</p>
    <LinkAccount provider={profile.provider} requireLink={Boolean(pending.requireLink)} email={profile.email}/></main>;
}
