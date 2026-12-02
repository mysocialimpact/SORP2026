import {createHash} from "node:crypto";
/** A fresh, isolated synthetic inbox: knowing its email does not grant access to its link. */
export function fixtureMailbox(cookie: string|null) {
  const key = cookie?.match(/(?:^|;\s*)__Host-sorp_free_inbox=([a-f0-9]{64})(?:;|$)/)?.[1];
  return key ? {key,email:"free-"+createHash("sha256").update(key).digest("hex").slice(0,32)+"@example.invalid"} : null;
}
