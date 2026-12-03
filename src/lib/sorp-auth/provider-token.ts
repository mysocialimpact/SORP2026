import { jwtVerify, type JWTVerifyGetKey } from "jose";
import { isIsolatedCustomerEmail } from "../customer-isolation.ts";

export async function providerIdentity(provider: "google" | "apple", token: string, nonce: string,
  audience: string, key: JWTVerifyGetKey) {
  const {payload} = await jwtVerify(token,key,{
    issuer:provider === "google" ? ["accounts.google.com","https://accounts.google.com"] : "https://appleid.apple.com",
    audience, algorithms:["RS256"],requiredClaims:["exp","iat","sub","nonce","email"]
  });
  if (!nonce || payload.nonce !== nonce || !payload.sub || typeof payload.email !== "string" ||
    (payload.azp && payload.azp !== audience) ||
    (payload.email_verified !== true && payload.email_verified !== "true") || isIsolatedCustomerEmail(payload.email)) {
    throw new Error("Verified identity required.");
  }
  return {provider,subject:payload.sub,email:payload.email.toLowerCase(),name:typeof payload.name === "string" ? payload.name : "SORP member"};
}
