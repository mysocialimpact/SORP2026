// Never contact a real identity provider or record redirect query/state/tokens.
import assert from "node:assert/strict";
import { POST } from "../../src/app/api/get-started-pilot/provider/route";
import { callbackFor, pilotProviders } from "../../src/lib/sorp-auth/free-provider-config";
async function run(){
 const origin="https://auth-fixture.example.invalid";
 if(new URL(process.env.SORP_AUTH_DATABASE_URL || "").hostname!=="127.0.0.1")throw Error("local fixture only");
 Object.assign(process.env,{SORP_AUTH_BASE_URL:origin,SORP_PILOT_CALLBACK_ORIGIN:origin,SORP_PILOT_OAUTH_TESTERS:"tester@example.invalid",
 SORP_PILOT_GOOGLE_CLIENT_ID:"fixture-google",SORP_PILOT_GOOGLE_CLIENT_SECRET:"fixture-google-secret",
 SORP_PILOT_APPLE_SERVICE_ID:"invalid.example.apple",SORP_PILOT_APPLE_CLIENT_SECRET:"fake-not-for-redemption"});
 for(const [provider,issuer] of [["google","https://accounts.google.com"],["apple","https://appleid.apple.com"]]){
  const route=origin+"/api/get-started-pilot/provider/?provider="+provider;
  const bad=await POST(new Request(route,{method:"POST",headers:{origin:"https://unrelated.invalid"}}));assert.equal(bad.status,403);
  const good=await POST(new Request(route,{method:"POST",headers:{origin}}));assert.equal(good.status,200,provider+" start");
  const response=await good.json();const url=new URL(response.url);
  assert.equal(url.origin,issuer);assert.equal(url.searchParams.get("redirect_uri"),origin+"/api/sorp-auth/callback/"+provider);
  assert.ok(url.searchParams.get("state"));assert.ok(good.headers.getSetCookie().length>0);assert.equal(callbackFor(url.pathname),null);
 }
 assert.equal(callbackFor("/api/sorp-auth/callback/apple/"),"apple");
 assert.equal(callbackFor("/api/sorp-auth/callback/apple/extra"),null);
 assert.deepEqual(pilotProviders({...process.env,VERCEL_ENV:"production"}),{google:false,apple:false});
 assert.deepEqual(pilotProviders({...process.env,SORP_AUTH_STAGING_ENABLED:"true"}),{google:false,apple:false});
 assert.deepEqual(pilotProviders({...process.env,SORP_PILOT_CALLBACK_ORIGIN:"https://wrong.example.invalid"}),{google:false,apple:false});
 console.log("PASS: both provider authorization requests reached their official URL, with fixed callback/state/cookie. No provider account contacted; external callback not tested.");
}
run().catch(()=>{console.error("Provider fixture failed; no parameters logged.");process.exitCode=1;});
