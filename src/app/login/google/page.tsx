import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { flowCookie, open, googleClient, callback } from "@/lib/sorp-auth/social";
import { GoogleButton } from "./provider-button";
export const metadata = { title:"Continue with Google", robots:{index:false,follow:false} };
export default async function GooglePage() {
  const flow = await open((await cookies()).get(flowCookie)?.value,"flow").catch(() => null);
  if (flow?.provider !== "google") redirect("/login/?provider_error=1");
  return <main id="main" className="gateway gateway-width account-page"><h1>Continue with Google</h1>
    <GoogleButton clientId={googleClient()} nonce={String(flow.nonce)} callbackURL={callback("google")}/>
    <p><a href={"/login/?return=" + encodeURIComponent(String(flow.next))}>Use another sign-in method</a></p></main>;
}
