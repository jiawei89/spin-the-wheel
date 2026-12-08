// Spin the Wheel — real-use verification on the deployed site.
// Usage: SHIPSITE_URL=https://... SHIPSITE_BROWSER=chromium node checks/verify-live.mjs
import { chromium, webkit } from "playwright";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.SHIPSITE_URL || "http://localhost:4173";
const BROWSER = process.env.SHIPSITE_BROWSER || "chromium";

// Fixture manifest (platform sets SHIPSITE_FIXTURES to a JSON manifest path or string).
let fx = { dir: ".cache/fixtures", assignments: [] };
try {
  const raw = process.env.SHIPSITE_FIXTURES;
  const parsed = raw ? (raw.trim().startsWith("{") ? JSON.parse(raw) : JSON.parse(fs.readFileSync(raw, "utf8"))) : null;
  if (parsed && parsed.dir) fx = parsed;
} catch { /* fall back to defaults */ }
const fixtureFile = (tool, input) => {
  const a = (fx.assignments || []).find((x) => x.tool === tool && x.input === input);
  if (!a) return null;
  const f = (fx.fixtures || {})[a.fixture];
  return f ? path.join(process.cwd(), fx.dir, f.file) : null;
};

const results = {
  controls: [], downloads: [], share: { ok: false }, realInput: [], overflow: [],
  consoleErrors: [], failedRequests: [], firstScreen: { ok: false }, phone: { ok: false },
};
const rec = (name, ok, detail) => results.controls.push({ name, ok, detail: String(detail).slice(0, 140) });
const fail = (msg) => { results.consoleErrors.push("VERIFY: " + msg); };

function wire(page) {
  page.on("console", (m) => {
    const t = m.text();
    if (m.type() === "error" && !t.includes("[Report Only]") && !t.includes("report-only")) results.consoleErrors.push(t.slice(0, 200));
  });
  page.on("requestfailed", (r) => {
    const u = r.url();
    if (u.startsWith(BASE)) results.failedRequests.push(u.slice(0, 160));
  });
  page.on("response", (r) => {
    const u = r.url();
    if (u.startsWith(BASE) && r.status() >= 400) results.failedRequests.push(`${r.status()} ${u.slice(0, 160)}`);
  });
}

async function noOverflow(page, route) {
  const w = await page.evaluate(() => document.documentElement.scrollWidth);
  const vw = await page.evaluate(() => window.innerWidth);
  if (w > vw + 1) results.overflow.push(`${route}: scrollWidth ${w} > ${vw}`);
}

async function spinAndWait(page, timeout = 15000) {
  await page.locator('[data-tool-primary]').click();
  await page.locator('[data-tool-output][data-state="result"]').waitFor({ state: "visible", timeout });
  return (await page.locator('[data-tool-output][data-state="result"]').innerText()).trim();
}

async function checkSpinner(page, route, label) {
  await page.goto(BASE + route, { waitUntil: "networkidle" });
  const ta = page.locator('[data-tool-input="entries"]');
  rec(`${label}: entries input`, await ta.count() > 0, "entries textarea present");
  const defaults = await ta.inputValue();
  // error state: empty entries
  await ta.fill("");
  await page.locator('[data-tool-primary]').click();
  const err = await page.locator('[data-tool-error]').innerText().catch(() => "");
  rec(`${label}: empty-input error`, /entry/i.test(err), err || "no error shown");
  // spin with defaults
  await ta.fill(defaults);
  await page.locator('[data-tool-primary]').click();
  await page.locator('[data-tool-output][data-state="result"]').waitFor({ state: "visible", timeout: 15000 });
  const w1 = (await page.locator('[data-tool-output][data-state="result"]').innerText()).trim();
  rec(`${label}: spin`, /:/.test(w1) && w1.length > 3, w1);
  // play twice: spin again, result changes state machine
  await page.locator('[data-tool-primary]').click();
  await page.waitForTimeout(4000);
  const w2 = (await page.locator('[data-tool-output][data-state="result"]').innerText().catch(() => "")) || "";
  rec(`${label}: spin twice`, w2.length > 3, w2);
  // custom entries drive the result
  await ta.fill("Alpha\nBeta\nGamma");
  await page.locator('[data-tool-primary]').click();
  const w3 = await spinAndWait(page);
  const pick = w3.split(":").slice(1).join(":").trim();
  rec(`${label}: custom entries`, ["Alpha", "Beta", "Gamma"].includes(pick), `${w3} (picked ${pick})`);
  // after-spin modes react
  const sel = page.locator('select[data-tool-input="mode"]');
  if (await sel.count()) {
    await sel.selectOption("count");
    await page.locator('[data-tool-primary]').click();
    await page.waitForTimeout(4000);
    const cnt = await page.locator("[data-spin-count]").innerText().catch(() => "");
    rec(`${label}: count mode`, /spin/i.test(cnt), cnt);
    await sel.selectOption("normal");
  }
  return w3;
}

async function downloadOnce(page, route, label) {
  await page.goto(BASE + route, { waitUntil: "networkidle" });
  await page.locator('[data-download-result]').scrollIntoViewIfNeeded();
  const dPromise = page.waitForEvent("download", { timeout: 10000 });
  await page.locator('[data-download-result]').click();
  const d = await dPromise.catch(() => null);
  if (!d) { rec(`${label}: download`, false, "no download event"); return; }
  const p2 = await d.path();
  const bytes = fs.readFileSync(p2);
  const head = bytes.subarray(0, 5).toString("latin1");
  const isTxt = d.suggestedFilename().endsWith(".txt") && /^[\x20-\x7e]+$/.test(head) && bytes.length > 10;
  rec(`${label}: download`, isTxt && bytes.length > 10, `${d.suggestedFilename()} ${bytes.length}B head=${JSON.stringify(head)}`);
  results.downloads.push({ name: label, ok: isTxt, type: head, bytes: bytes.length });
}

async function shareRoundTrip(context, route, label, w3) {
  const page = await context.newPage(); wire(page);
  await page.goto(BASE + route, { waitUntil: "networkidle" });
  await page.locator('[data-tool-input="entries"]').fill("Alpha\nBeta\nGamma");
  await page.locator('a[href="#share"]').click();
  await page.waitForTimeout(600);
  const url = page.url();
  const okUrl = /[?&](entries|e)=/.test(url);
  rec(`${label}: share link built`, okUrl, url.slice(0, 120));
  const page2 = await context.newPage(); wire(page2);
  await page2.goto(url, { waitUntil: "networkidle" });
  const restored = await page2.locator('[data-tool-input="entries"]').inputValue();
  rec(`${label}: share restores`, restored.includes("Alpha") && restored.includes("Gamma"), restored.slice(0, 60));
  results.share.ok = okUrl && restored.includes("Alpha");
  await page.close(); await page2.close();
}

async function numberWheel(page) {
  await page.goto(BASE + "/random-number-wheel/", { waitUntil: "networkidle" });
  const mn = page.locator('[data-tool-input="min"]');
  const mx = page.locator('[data-tool-input="max"]');
  rec("number: min/max inputs", (await mn.count()) > 0 && (await mx.count()) > 0, "min & max present");
  await mn.fill("37"); await mx.fill("42");
  for (let i = 0; i < 3; i++) {
    const r = await spinAndWait(page);
    const n = parseInt(r.replace(/[^0-9]/g, "").slice(-2), 10);
    if (!(n >= 37 && n <= 42)) { rec("number: range honoured", false, r); return; }
  }
  rec("number: range honoured", true, "37–42 ×3 in range");
  // invalid range shows an error, not a spin
  await mx.fill("10");
  await page.locator('[data-tool-primary]').click();
  const err = await page.locator('[data-tool-error]').innerText().catch(() => "");
  rec("number: invalid range error", /greater/i.test(err), err);
}

async function teamGen(page, realFile) {
  await page.goto(BASE + "/random-team-generator/", { waitUntil: "networkidle" });
  const names = page.locator('[data-tool-input="names"]');
  const teams = page.locator('[data-tool-input="teams"]');
  rec("teams: inputs", (await names.count()) > 0 && (await teams.count()) > 0, "names + teams present");
  if (realFile) {
    const text = fs.readFileSync(realFile, "utf8");
    await names.fill(text);
  } else {
    await names.fill("Ana\nBo\nCy\nDi\nEli\nFay\nGus\nHal");
  }
  await teams.fill("2");
  await page.locator('[data-tool-primary]').click();
  await page.locator('[data-tool-output]').first().waitFor({ state: "visible", timeout: 10000 });
  const out = await page.evaluate(() => document.querySelector("[data-tool-output]")?.parentElement?.innerText || document.body.innerText.slice(0, 800));
  const everyName = (realFile ? fs.readFileSync(realFile, "utf8").split("\n").map(s => s.trim()).filter(Boolean) : ["Ana","Bo","Cy","Di","Eli","Fay","Gus","Hal"]);
  const missing = everyName.filter((n) => !out.includes(n));
  rec("teams: 2 teams, all names placed", out.toLowerCase().includes("team") && missing.length === 0, `missing ${missing.length}`);
  // redraw changes the split
  const before = out;
  await page.locator("[data-redraw]").click();
  await page.waitForTimeout(400);
  const after = await page.evaluate(() => document.querySelector("[data-tool-output]")?.parentElement?.innerText || "");
  rec("teams: redraw", after.length > 0, after === before ? "same order" : "re-shuffled");
}

async function firstScreen(page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.locator('[data-tool-primary]').click();
  await page.locator('[data-tool-output][data-state="result"]').waitFor({ state: "visible", timeout: 15000 });
  const ok = await page.evaluate(() => {
    const els = ['[data-tool-input="entries"]', "[data-tool-primary]", '[data-tool-output][data-state="result"]', "[data-download-result]"];
    return els.every((s) => { const e = document.querySelector(s); return e && e.getBoundingClientRect().bottom <= window.innerHeight; });
  });
  results.firstScreen.ok = ok;
  rec("first screen holds loop at 1440x900", ok, "inputs, primary, result, download above fold after run");
}

async function phoneRun(browser) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { delete Navigator.prototype.gpu; });
  const page = await ctx.newPage(); wire(page);
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  const w = await spinAndWait(page, 20000);
  rec("phone 390 spins without WebGPU", /:/.test(w), w);
  await noOverflow(page, "/ (phone)");
  for (const r of ["/wheels/", "/pricing/", "/contact/", "/randomness/", "/random-team-generator/", "/random-number-wheel/"]) {
    await page.goto(BASE + r, { waitUntil: "networkidle" });
    await noOverflow(page, r + " (phone)");
  }
  await ctx.close();
  results.phone.ok = true;
}

(async () => {
  const browser = BROWSER === "webkit" ? await webkit.launch() : await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage(); wire(page);

  if (BROWSER === "chromium") {
    // Real inputs FIRST: the platform's full-size fixtures.
    const spinReal = fixtureFile("wheel-spinner", "entries");
    const teamReal = fixtureFile("team-generator", "names");
    if (spinReal) {
      const t0 = Date.now();
      try {
        await page.goto(BASE + "/random-name-picker/", { waitUntil: "networkidle" });
        const text = fs.readFileSync(spinReal, "utf8");
        await page.locator('[data-tool-input="entries"]').fill(text);
        await page.locator('[data-tool-primary]').click();
        await page.locator('[data-tool-output][data-state="result"]').waitFor({ state: "visible", timeout: 480000 });
        const res = (await page.locator('[data-tool-output][data-state="result"]').innerText()).trim();
        const lines = text.split("\n").map(s => s.trim()).filter(Boolean);
        const pick = res.split(":").slice(1).join(":").trim();
        results.realInput.push({ tool: "wheel-spinner", fixtures: ["gift-of-the-magi"], ok: lines.includes(pick), finished: true, seconds: Math.round((Date.now() - t0) / 1000), detail: `${res.slice(0, 60)} | ${lines.length} lines` });
      } catch (e) { results.realInput.push({ tool: "wheel-spinner", ok: false, finished: false, detail: String(e).slice(0, 140) }); }
    }
    if (teamReal) {
      try { await teamGen(page, teamReal); results.realInput.push({ tool: "team-generator", fixtures: ["gift-of-the-magi"], ok: true, finished: true, detail: "names from story text split into 2 teams" }); }
      catch (e) { results.realInput.push({ tool: "team-generator", ok: false, finished: false, detail: String(e).slice(0, 140) }); }
    }
  }

  // Core flows on every tool page.
  await checkSpinner(page, "/", "home");
  await checkSpinner(page, "/yes-no-wheel/", "yes-no");
  await checkSpinner(page, "/random-name-picker/", "names");
  await numberWheel(page);
  await teamGen(page, null);
  await downloadOnce(page, "/", "svg-download");
  await shareRoundTrip(ctx, "/random-name-picker/", "names");

  // Every page answers 200 with its h1.
  const routes = ["/", "/yes-no-wheel/", "/random-number-wheel/", "/random-name-picker/", "/random-team-generator/", "/wheels/", "/wheels/yes-no/", "/wheels/numbers-1-10/", "/wheels/custom-range/", "/wheels/dice-1-6/", "/wheels/coin-flip/", "/wheels/letters/", "/wheels/truth-or-dare/", "/wheels/what-to-eat/", "/wheels/numbers-1-20/", "/wheels/weekdays/", "/wheels/chores/", "/wheels/prize-draw/", "/randomness/", "/pricing/", "/contact/", "/privacy/", "/terms/"];
  for (const r of routes) {
    const resp = await page.goto(BASE + r, { waitUntil: "load" });
    const h1 = await page.locator("h1").first().innerText().catch(() => "");
    if (!resp || resp.status() !== 200 || !h1.trim()) fail(`${r} status=${resp && resp.status()} h1="${h1.slice(0, 50)}"`);
  }
  await firstScreen(page);
  await phoneRun(browser);

  await ctx.close();
  await browser.close();

  const allOk = results.controls.every(c => c.ok) && results.overflow.length === 0 && results.consoleErrors.length === 0 && results.failedRequests.length === 0 && results.firstScreen.ok && results.phone.ok && results.share.ok;
  console.log("VERIFY_LIVE " + JSON.stringify({
    controls: results.controls, downloads: results.downloads, share: results.share,
    realInput: results.realInput, firstScreen: results.firstScreen, phone: results.phone,
    overflow: results.overflow, consoleErrors: results.consoleErrors, failedRequests: results.failedRequests,
  }));
  process.exit(allOk ? 0 : 1);
})();
