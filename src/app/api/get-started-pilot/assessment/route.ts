import { validDraft } from "@/features/director/model";
import { freePilotOwner } from "@/lib/sorp-auth/free-pilot-owner";
import { sorpAuthPool } from "@/lib/sorp-auth/auth";
import { freeAccountPilotEnabled } from "@/lib/sorp-auth/get-started-pilot-paths";
import { previewMailEnabled } from "@/lib/sorp-auth/preview-mail";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const reply = (v: unknown, status=200) => Response.json(v,{status,headers:{"cache-control":"private, no-store",vary:"Cookie"}});
function allowed(request:Request) {
  return freeAccountPilotEnabled() && previewMailEnabled() && new URL(request.url).origin === process.env.SORP_AUTH_BASE_URL;
}
export async function GET(request:Request) {
  if (!allowed(request)) return reply({},404);
  try {
    const owner = await freePilotOwner(request.headers); if (!owner) return reply({signedIn:false},401);
    const rows = await sorpAuthPool().query("SELECT data,revision,updated_at FROM sorp_auth.pilot_free_readiness WHERE user_id=$1",[owner.id]);
    return reply({signedIn:true,account:owner,progress:rows.rows[0] || null});
  } catch { return reply({error:"Could not open this preview assessment."},503); }
}
export async function POST(request:Request) {
  if (!allowed(request)) return reply({},404);
  if (request.headers.get("origin") !== new URL(request.url).origin || request.headers.get("sec-fetch-site") === "cross-site") return reply({},403);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") return reply({},415);
  try {
    const owner = await freePilotOwner(request.headers); if (!owner) return reply({signedIn:false},401);
    const reader = request.body?.getReader(); if (!reader) return reply({},400);
    const chunks:Uint8Array[]=[]; let size=0;
    try { for (;;) { const {done,value}=await reader.read(); if(done) break;
      size+=value.length; if(size>65000) {await reader.cancel();return reply({},413);} chunks.push(value);
    } } finally {reader.releaseLock();}
    let v;
    try {v=JSON.parse(Buffer.concat(chunks).toString("utf8"));} catch{return reply({},400);}
    if (!v || typeof v !== "object" || Object.keys(v).some(k=>!["accountId","data","revision"].includes(k)) ||
        !validDraft(v.data) || Object.keys(v.data).some(k=>!["version","step","ratings","reflections","completed","organisation"].includes(k)) ||
        !Number.isSafeInteger(v.revision) || v.revision<0 || v.revision>2147483646) return reply({},400);
    if (v.accountId !== owner.id) return reply({error:"Your account has changed. Reload before saving."},409);
    const result = v.revision===0
      ? await sorpAuthPool().query("INSERT INTO sorp_auth.pilot_free_readiness(user_id,data) VALUES($1,$2::jsonb) ON CONFLICT DO NOTHING RETURNING revision,updated_at",[owner.id,JSON.stringify(v.data)])
      : await sorpAuthPool().query("UPDATE sorp_auth.pilot_free_readiness SET data=$2::jsonb,revision=revision+1,updated_at=now() WHERE user_id=$1 AND revision=$3 RETURNING revision,updated_at",[owner.id,JSON.stringify(v.data),v.revision]);
    return result.rowCount ? reply({saved:true,...result.rows[0]}) : reply({error:"A newer answer is already saved. Reload first."},409);
  } catch { return reply({error:"Could not save this preview assessment."},503); }
}
