import "server-only";
import { isIsolatedCustomerIdentity } from "@/lib/customer-isolation";
import { independentIdentity } from "./identity";
import { sorpAuthPool } from "./auth";
import { freeAccountPilotEnabled } from "./get-started-pilot-paths";
import { previewMailEnabled } from "./preview-mail";
import { pilotTester } from "./free-provider-config";

export async function freePilotOwner(headers: Headers) {
  if (!freeAccountPilotEnabled() || !previewMailEnabled() || process.env.SORP_AUTH_STAGING_ENABLED === "true" || !headers.get("cookie")) return null;
  const identity = await independentIdentity(headers);
  if (!identity || isIsolatedCustomerIdentity(identity) || identity.platformAccess.founder ||
      identity.platformAccess.memberships.length || identity.platformAccess.activeClientAccess.length ||
      identity.platformAccess.approvalRequests.length) return null;
  const {id,email,name} = identity.account;
  if (!/^[^@\s]+@example\.invalid$/i.test(email) && !pilotTester(email, process.env)) return null;
  // Exclude revoked memberships or a founder whose session has not passed step-up.
  const row = await sorpAuthPool().query(
    'SELECT 1 FROM sorp_auth.membership WHERE user_id=$1 UNION ALL SELECT 1 FROM sorp_auth.founder_grant WHERE user_id=$1 LIMIT 1',[id]);
  return row.rows.length ? null : {id, name, organisation:""};
}
