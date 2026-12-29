import { chromium, webkit } from "playwright";

const base = (process.env.SHIPSITE_URL || "").replace(/\/$/, "");
const which = process.env.SHIPSITE_BROWSER || "chromium";
if (!base) { console.error("SHIPSITE_URL missing"); process.exit(1); }

const controls = [], consoleErrors = [], failedRequests = [], overflow = [];
let failed = false;
const note = (name, ok, detail) => { controls.push({ name, ok, detail }); if (!ok) failed = true; };

const setSelect = async (page, id, v) => page.selectOption(`#${id}`, v);
const setNum = async (page, id, v) => page.fill(`#${id}`, String(v));
const resultText = (page) => page.locator('[data-tool-output="hubspot-cost-calculator"]').innerText();

async function run(page) {
  await page.goto(base + "/", { waitUntil: "networkidle" });
  const tool = page.locator('[data-shipsite-tool="hubspot-cost-calculator"]');
  note("tool present", (await tool.count()) === 1, "calculator on /");
  note("empty result before input", !(await resultText(page)).match(/\$|€|£/) && (await page.locator('[data-tool-output]').getAttribute("data-state")) !== "success", (await resultText(page)).slice(0, 60));

  // Acceptance sample 1
  await setSelect(page, "price-list", "us"); await setSelect(page, "hub", "sales"); await setSelect(page, "tier", "professional");
  await setNum(page, "seats", 6); await setSelect(page, "billing", "annual");
  await page.click('button[type="submit"]');
  await page.waitForSelector('[data-tool-output][data-state="success"]', { timeout: 8000 });
  let txt = await resultText(page);
  note("us sales pro annual", txt.includes("$6,480") && txt.includes("$1,500") && txt.includes("$7,980"), txt.replace(/\s+/g, " ").slice(0, 90));

  // billing switch
  await setSelect(page, "billing", "monthly"); await page.click('button[type="submit"]');
  await page.waitForTimeout(300); txt = await resultText(page);
  note("billing monthly", txt.includes("$600") && txt.includes("100 a seat") && txt.includes("1 months"), txt.replace(/\s+/g, " ").slice(0, 90));

  // unseen input: EU enterprise with credits, packs, ops seats, onboarding quote
await setSelect(page, "price-list", "eu");   await setSelect(page, "tier", "enterprise"); await setSelect(page, "billing", "annual");
  await setNum(page, "seats", 4); await page.click("#cost-calculator details summary"); await setNum(page, "extra-credits", 2500);
  await setNum(page, "capacity-packs", 3); await setNum(page, "ops-seats", 2); await setNum(page, "onboarding-quote", 3500);
  await page.click('button[type="submit"]'); await page.waitForTimeout(300); txt = await resultText(page);
  note("EU enterprise with extras", txt.includes("€8,400") && txt.includes("€300") && txt.includes("€360") && txt.includes("€1,200") && txt.includes("€3,500") && txt.includes("€13,760"), txt.replace(/\s+/g, " ").slice(0, 140));

  // error state: blank seats
  await setNum(page, "seats", ""); await page.click('button[type="submit"]'); await page.waitForTimeout(200);
  const err = await page.locator('[data-tool-output]').getAttribute("data-error");
  note("blank seats error", !!err && (await page.locator(".hpc-field-error").count()) > 0, String(err));
  await setNum(page, "seats", 2);

  // copy
  await page.click('button[type="submit"]'); await page.waitForTimeout(200);
  const copyBtn = page.locator(".hpc-secondary"); await copyBtn.click(); await page.waitForTimeout(200);
  note("copy breakdown", (await copyBtn.innerText()).toLowerCase().includes("copied"), await copyBtn.innerText());

  // samples: try, verify value, undo
  const samples = page.locator("[data-shipsite-sample] .hpc-sample");
  const n = await samples.count();
  const expects = [["€8,640", "€480", "€12,120"], ["$7,980"], ["£324"], ["$12,600"]];
  for (let i = 0; i < n; i++) {
    const row = samples.nth(i);
    const before = await page.locator("#seats").inputValue();
    await row.locator("button").click(); await page.waitForSelector('[data-tool-output][data-state="success"]', { timeout: 5000 });
    const t = await resultText(page); const ok = expects[i].every((v) => t.includes(v));
    note(`sample ${i + 1}`, ok, t.replace(/\s+/g, " ").slice(0, 70));
    const undo = row.locator("button");
    note(`sample ${i + 1} undo`, (await undo.innerText()).toLowerCase().includes("undo"), await undo.innerText());
    await undo.click(); await page.waitForTimeout(150);
    note(`sample ${i + 1} undo restores input`, (await page.locator("#seats").inputValue()) === before, "seats " + (await page.locator("#seats").inputValue()));
  }

  // every select option reachable
  for (const id of ["price-list", "hub", "tier", "billing"]) note(`select ${id}`, (await page.locator(`#${id} option`).count()) >= 2, `${await page.locator(`#${id} option`).count()} options`);

  const sw = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (sw > 0) { overflow.push({ page: "/", viewport: 1440, scrollWidth: sw }); failed = true; }
  // first screen at 1440x900
  await page.setViewportSize({ width: 1440, height: 900 }); await page.waitForTimeout(200);
  await page.evaluate(() => window.scrollTo(0, 0));
  const fits = await page.evaluate(() => { const o = []; const ok = ["#seats", 'button[type="submit"]', "[data-tool-output]"].every((s) => { const r = document.querySelector(s)?.getBoundingClientRect(); o.push(s + ":" + (r ? Math.round(r.top) + "-" + Math.round(r.bottom) : "none")); return r && r.bottom <= window.innerHeight && r.top >= 0; }); window.__fs = o.join(" "); return ok; });
  await page.click("#cost-calculator details summary"); await page.waitForTimeout(200);
note("first screen holds loop", fits, "seats, submit, result within 900 " + (await page.evaluate(() => window.__fs)) + " h=" + (await page.evaluate(() => window.innerHeight)));
}

const engine = which === "webkit" ? webkit : chromium;
const browser = await engine.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, });
// the deployed build must be the one this tree built: wait until its chunk set matches dist/index.html (a deploy may still be swapping)
try {
  const want = [...(await (await import("node:fs/promises")).readFile("dist/index.html", "utf8")).matchAll(/\/_next\/static\/chunks\/[^"']+\.js/g)].map((m) => m[0]);
  const chunkSet = async () => [...new Set([...(await (await fetch(base + "/", { cache: "no-store" })).text()).matchAll(/\/_next\/static\/chunks\/[^"']+\.js/g)].map((m) => m[0]))];
  let got = await chunkSet(); const t0 = Date.now();
  while (want.length && got.join() !== [...new Set(want)].sort().join() && Date.now() - t0 < 25000) { await new Promise((r) => setTimeout(r, 1500)); got = await chunkSet(); }
  note("deployed build matches dist", !want.length || got.join() === [...new Set(want)].sort().join(), got.length + " chunks served");
} catch (e) { note("deployed build matches dist", false, String(e).slice(0, 80)); }
const page = await ctx.newPage();
page.on("console", (m) => { if (m.type() === "error" && !/Report Only|report-only/i.test(m.text())) consoleErrors.push(m.text().slice(0, 160)); });
page.on("pageerror", (e) => consoleErrors.push(String(e).slice(0, 160)));
page.on("requestfailed", (r) => { if (r.url().startsWith(base)) failedRequests.push(r.url().slice(0, 120)); });
page.on("response", (r) => { if (r.status() >= 400 && r.url().startsWith(base)) failedRequests.push(`${r.status()} ${r.url().slice(0, 100)}`); });
try { await run(page); } catch (e) { note("run", false, String(e).slice(0, 200)); }

// inner pages
for (const p of ["/about/", "/contact/", "/privacy/", "/terms/", "/cookies/"]) {
  await page.setViewportSize({ width: 1440, height: 900 });
  const resp = await page.goto(base + p, { waitUntil: "networkidle" });
  note(`page ${p}`, !!resp && resp.status() === 200 && (await page.locator("main h1").count()) === 1, `status ${resp && resp.status()}`);
  const sw = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (sw > 0) { overflow.push({ page: p, viewport: 1440, scrollWidth: sw }); failed = true; }
  if (p === "/contact/") {
    await page.fill('input[name="name"]', "Live check");
    await page.fill('textarea[name="message"]', "Could you add Service Hub to the calculator? Sent by the site's own live check.");
    await page.fill('input[name="email"]', "qa@example.com");
    await page.click('form[data-shipsite-contact] button[type="submit"]');
    await page.waitForSelector('[data-shipsite-status]:not(:empty)', { timeout: 10000 });
    const st = (await page.locator("[data-shipsite-status]").innerText()).trim();
    note("contact submit", /stored|received|sent|thank/i.test(st), st.slice(0, 100));
  }
}

// phone: core job with touch, no WebGPU needed but removed as asked
if (which === "chromium") {
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, });
  await mctx.addInitScript(() => { delete Navigator.prototype.gpu; });
  const m = await mctx.newPage();
  m.on("console", (e) => { if (e.type() === "error" && !/Report Only|report-only/i.test(e.text())) consoleErrors.push("m: " + e.text().slice(0, 120)); });
  m.on("pageerror", (e) => consoleErrors.push("m: " + String(e).slice(0, 160)));
  await m.goto(base + "/", { waitUntil: "networkidle" });
  await m.locator("[data-shipsite-sample] .hpc-sample").nth(1).locator("button").tap();
  await m.waitForSelector('[data-tool-output][data-state="success"]', { timeout: 8000 });
  const t = await resultText(m);
  note("phone sample result", t.includes("$7,980"), t.replace(/\s+/g, " ").slice(0, 60));
  await m.locator("[data-shipsite-sample] .hpc-sample").nth(1).locator("button").tap();
  await m.selectOption("#price-list", "uk"); await m.selectOption("#tier", "starter");
  await m.fill("#seats", "3"); await m.selectOption("#billing", "monthly");
  await m.locator('button[type="submit"]').tap();
  await m.waitForSelector('[data-tool-output][data-state="success"]', { timeout: 8000 });
  note("phone own input", (await resultText(m)).includes("£324"), (await resultText(m)).replace(/\s+/g, " ").slice(0, 60));
  for (const p of ["/", "/about/", "/contact/"]) {
    await m.goto(base + p, { waitUntil: "networkidle" });
    const sw = await m.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (sw > 0) { overflow.push({ page: p, viewport: 390, scrollWidth: sw }); failed = true; }
  }
  await m.goto(base + "/", { waitUntil: "networkidle" });
  const vis = await m.evaluate(() => { const r = document.querySelector('button[type="submit"]')?.getBoundingClientRect(); return !!r && r.bottom <= window.innerHeight; });
  note("phone start button in first screen", vis, "");
  await mctx.close();
}

await browser.close();
const clean = (a) => a.filter((v, i) => a.indexOf(v) === i);
if (consoleErrors.length) failed = true; if (failedRequests.length) failed = true;
console.log("VERIFY_LIVE " + JSON.stringify({ controls, consoleErrors: clean(consoleErrors), failedRequests: clean(failedRequests), overflow }));
process.exit(failed ? 1 : 0);
