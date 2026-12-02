/** Run ONLY against a disposable local SORP server/database; no mail, payment or remote AI calls. */
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {Client} from 'pg';
const origin=process.env.SORP_AUTH_BASE_URL;
const addr=new URL(process.env.SORP_AUTH_DATABASE_URL);
if(!origin || new URL(origin).hostname!=='localhost' || addr.hostname!=='127.0.0.1' ||
   addr.pathname!=='/sorp_flagship_pr94' || process.env.SORP_AUTH_PREVIEW_MAIL!=='true') throw Error('Disposable local fixture required');
const relative='/api/get-started-pilot/';
function browser(){
  const cookies=new Map();
  return async function visit(path,body,opts={}){
    const url=new URL(path,origin);assert.equal(url.origin,origin);const h={cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),...opts};
    if(body){h.origin=opts.origin || origin;h['content-type']='application/json';}
    const res=await fetch(url,{method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,headers:h,redirect:'manual'});
    for(const item of res.headers.getSetCookie()){const pair=item.split(';')[0],i=pair.indexOf('=');cookies.set(pair.slice(0,i),pair.slice(i+1));}
    return {status:res.status,location:res.headers.get('location'),value:await res.json().catch(()=>null)};
  };
}
async function enroll(){
  const visit=browser(),password=randomBytes(24).toString('hex');const email=(await visit(relative,{action:'fixture-inbox'})).value.email;
  assert.match(email,/@example\.invalid$/);const signup=await visit(relative,{action:'signup',name:'Fixture',email,password});
  assert.equal(signup.status,202);
  assert.equal((await visit(relative,{action:'login',email,password})).status,401);
  const mail=await visit(relative+'?action=fixture-inbox');assert.ok(mail.value.link,'No owner-bound fixture message returned');
  const verify=await visit(mail.value.link);assert.equal(verify.status,303);assert.ok(verify.location?.endsWith('?verified=1'),'Verification failed');
  const result=await visit(relative,{action:'login',email,password});
  assert.equal(result.status,200);assert.equal(result.value.signedIn,true);return visit;
}
const tool=relative+'assessment/';
assert.equal((await browser()(tool)).status,401);
const a=await enroll(),b=await enroll();
const A=(await a(tool)).value,B=(await b(tool)).value;
assert.ok(A.account.id && B.account.id && A.account.id!==B.account.id);
const data={version:1,ratings:Array(21).fill(1),reflections:Array(4).fill(''),step:1,completed:false,organisation:''};
const body={data,revision:0,accountId:A.account.id};
assert.equal((await a(tool,body)).status,200);
assert.equal((await a(tool,body)).status,409);
assert.equal((await b(tool,body)).status,409);
assert.equal((await b(tool)).value.progress,null);
assert.equal((await a(tool,{...body,revision:1},{origin:'https://other.invalid'})).status,403);
assert.equal((await a(tool,{...body,revision:1,action:'promote'})).status,400);
assert.equal((await a(tool)).value.progress.revision,1);
assert.equal((await a('/api/sorp-auth-preview/')).status,404);
assert.equal((await a('/api/sorp-auth/get-session/')).status,404);
const db=new Client({connectionString:process.env.SORP_AUTH_DATABASE_URL});await db.connect();
assert.equal((await db.query('SELECT COUNT(*)::int n FROM sorp_auth.membership')).rows[0].n,0);
assert.equal((await db.query('SELECT COUNT(*)::int n FROM sorp_auth.founder_grant')).rows[0].n,0);
await db.end();
console.log('PASS: two real synthetic new accounts; verified email; own assessment; stale/cross-account and cross-origin writes denied; global auth off; no memberships or founder grants');
