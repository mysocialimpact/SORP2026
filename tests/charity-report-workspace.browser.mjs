import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { chromium, devices } from "playwright";

// Requires npm run build. Only the disposable account service and local app are reachable by the fixture.
const account = createServer(async (request, response) => {
  response.setHeader("content-type", "application/json");
  if (!request.url.startsWith("/api/readiness-account")) { response.writeHead(404).end("{}"); return; }
  let signedIn = (request.headers.cookie || "").includes("sorp_qa=local_only");
  if (request.method === "POST") {
    let body = "";
    for await (const chunk of request) body += chunk;
    const identity = JSON.parse(body);
    if (identity.action !== "login" || identity.email !== "fixture@example.invalid" || identity.password !== "local-fixture-only") {
      response.writeHead(403).end("{}"); return;
    }
    response.setHeader("set-cookie", "sorp_qa=local_only; Path=/; HttpOnly; SameSite=Lax");
    signedIn = true;
  }
  response.end(JSON.stringify(signedIn ? {signedIn, account:{id:"synthetic-owner", email:"fixture@example.invalid", name:"Fixture"}, platformAccess:{memberships:[]}} : {signedIn}));
});
account.listen(0, "127.0.0.1");
await once(account, "listening");
const portReservation = createServer();
portReservation.listen(0, "127.0.0.1");
await once(portReservation, "listening");
const port = portReservation.address().port;
await new Promise(resolve => portReservation.close(resolve));
const base = new URL("http://127.0.0.1:" + port);
const project = fileURLToPath(new URL("../", import.meta.url));
const app = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
  cwd: project,
  env: { PATH: process.env.PATH, NODE_ENV: "production", NEXT_TELEMETRY_DISABLED: "1", SORP_BACKEND_ORIGIN: "http://127.0.0.1:" + account.address().port },
  stdio: "ignore",
});
const root = "/charity-impact-reports/";
const doc = "11111111-1111-4111-8111-111111111111";
const review = "22222222-2222-4222-8222-222222222222";
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium", args: ["--no-sandbox"] });
  for (let attempt = 0; attempt < 100; attempt++) {
    if (await fetch(base).then(r => r.ok).catch(() => false)) break;
    await sleep(100);
  }
  for (const [label, options, lens] of [
    ["phone", devices["iPhone 13"], "claims"],
    ["desktop", { viewport: { width: 1440, height: 900 } }, "excellence"],
  ]) {
    const page = await browser.newPage(options);
    await page.route("**/*", route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
    const navigations = [];
    const starts = [];
    const captures = [];
    async function capture(step, locator) {
      const dir = process.env.SORP_LOCAL_EVIDENCE_DIR;
      if (!dir) return;
      await mkdir(dir, {recursive:true});
      const filename = label + "-" + step + ".png";
      await locator.scrollIntoViewIfNeeded();
      await page.screenshot({path:join(dir, filename), animations:"disabled"});
      captures.push({step, url:page.url(), filename});
    }
    let uploaded = false, polls = 0;
    page.on("framenavigated", frame => { if (frame === page.mainFrame()) navigations.push(frame.url()); });
    const noSession = await page.request.post(new URL("/api/charity-impact-workspace/?action=list", base).href, { data: {} });
    assert.equal(noSession.status(), 401);
    await page.route("**/api/charity-impact-workspace/?*", async route => {
      const request = route.request();
      assert.match(request.headers().cookie || await request.headerValue("cookie") || "", /sorp_qa=local_only/);
      const action = new URL(request.url()).searchParams.get("action");
      let response;
      if (action === "begin") {
        assert.equal(request.postDataJSON().consent, true);
        response = { id: doc, chunkSize: 3000000 };
      } else if (action === "part") {
        assert.ok(request.postDataBuffer().subarray(0,5).equals(Buffer.from("%PDF-")));
        uploaded = true;
        response = { ok: true };
      } else if (action === "finish") {
        assert.ok(uploaded);
        response = { id: doc };
      } else if (action === "review" && request.postDataJSON().id === doc) {
        response = { id: doc, title: "Fixture charity report", framework: "document", status: "complete", siblings: [], availablePerspectives: ["claims", "excellence"], result: null };
      } else if (action === "start") {
        starts.push(request.postDataJSON());
        response = { id: review };
      } else if (action === "review" && request.postDataJSON().id === review) {
        const done = ++polls > 1;
        response = { id: review, title: "Fixture snapshot", framework: lens, status: done ? "complete" : "running", siblings: [],
          result: done ? { verdict:"Fixture snapshot complete", overall:null, withheld:"No fixture score", note:"Synthetic example", priorities:[], pillars:[], strengths:[], opportunities:[] } : null,
          purchases: done ? ["claims", "excellence", "report"].map(framework => ({tier:"advanced", framework, status:"ready", result:{summary:"Fixture paid result for " + framework, sections:[]}})) : [] };
      } else if (action === "list") response = { reports: [{id: review, title:"Fixture snapshot"}] };
      else if (action === "research") response = { reports: [] };
      else throw Error("Unexpected fixture action " + action);
      await route.fulfill({json:response});
    });
    await page.goto(new URL(root, base).href);
    await page.getByRole("link", {name:"Start my free review"}).click();
    await page.getByRole("link", {name:"Sign in to review my report"}).click();
    await page.getByLabel("Email address", {exact:true}).fill("fixture@example.invalid");
    await page.getByLabel("Password", {exact:true}).fill("local-fixture-only");
    await page.getByRole("button", {name:/Log in to SORP2026/}).click();
    await page.waitForURL(url => url.pathname === root && url.hash === "#submit-a-report");
    const file = {name:"example.pdf", mimeType:"application/pdf", buffer:Buffer.from("%PDF-1.7\nSynthetic input for user interface testing only.\n%%EOF")};
    if (label === "phone") {
      const picker = page.waitForEvent("filechooser");
      await page.getByRole("button", {name:"Choose a file"}).click();
      await (await picker).setFiles(file);
    } else {
      await page.getByText("Drop your report here").evaluate((target, bytes) => {
        const transfer = new DataTransfer();
        transfer.items.add(new File([new Uint8Array(bytes)], "example.pdf", {type:"application/pdf"}));
        target.dispatchEvent(new DragEvent("drop", {dataTransfer:transfer, bubbles:true, cancelable:true}));
      }, [...file.buffer]);
    }
    await capture("upload", page.getByText("Selected: example.pdf"));
    await page.getByLabel(/I have permission/).check();
    await page.getByRole("button", {name:/Continue to my assessments/}).click();
    const intake = page.locator("#submit-a-report");
    await intake.getByRole("button", {name:/Start Social Impact Claims Code/}).waitFor();
    assert.equal(await intake.getByRole("button", {name:/Start Impact Design/}).count(), 0);
    assert.deepEqual(starts, []);
    await intake.getByRole("button", {name:lens === "claims" ? "Start Social Impact Claims Code" : "Start Social Impact Excellence"}).click();
    await intake.getByRole("progressbar").waitFor();
    await capture("progress", intake.getByRole("progressbar"));
    await intake.getByText("Fixture snapshot complete").waitFor();
    await capture("results", intake.getByText("Fixture snapshot complete"));
    for (const f of ["claims", "excellence", "report"]) await intake.getByText("Fixture paid result for " + f).waitFor();
    assert.deepEqual(starts, [{id:doc,framework:lens}]);
    await intake.getByRole("link", {name:"My saved reports"}).click();
    const saved = page.getByRole("link", {name:"Fixture snapshot"});
    await capture("history", saved);
    await saved.click();
    await page.waitForURL(url => url.pathname === root + "workspace/" + review + "/");
    await page.getByText("Fixture snapshot complete").waitFor();
    assert.ok(navigations.every(url => new URL(url).origin === base.origin));
    assert.deepEqual(await page.locator('a[href*="myimpactdirector.com"]').allTextContents(), []);
    if (process.env.SORP_LOCAL_EVIDENCE_DIR) {
      await writeFile(join(process.env.SORP_LOCAL_EVIDENCE_DIR, label + "-urls.json"), JSON.stringify({
        environment:"Local disposable account and simulated report responses", navigations, captures
      }, null, 2));
    }
    await page.close();
    console.log(label + " local fixture passed: SORP sign-in, return, PDF, single selected start, inline progress, three receipt-result displays, history and deep link");
  }
} finally {
  await browser?.close();
  app.kill();
  account.close();
}
