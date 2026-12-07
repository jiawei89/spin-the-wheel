// Spin the Wheel — functional gate on the deployed site.
// Real input first (gift-of-the-magi.txt into the home wheel), then every
// control, the share round trip, the phone context, and a WebKit run.
import { chromium, webkit } from "playwright";
import { readFileSync } from "node:fs";
import path from "node:path";

const URL_BASE = process.env.SHIPSITE_URL || "http://localhost:4173";
const BROWSER = process.env.SHIPSITE_BROWSER || "chromium";
let FIX_DIR = ".cache/fixtures";
let FIX_FILE = "gift-of-the-magi.txt";
try {
  const m = JSON.parse(process.env.SHIPSITE_FIXTURES || "null");
  if (m?.dir) FIX_DIR = m.dir;
  const f = m?.fixtures?.["text-gift-of-the-magi"]?.file;
  if (f) FIX_FILE = f;
} catch {}

const results = { controls: [], downloads: [], share: { ok: false }, overflow: [], consoleErrors: [], failedRequests: [], realInput: [] };
const note = (name, ok, detail) => { results.controls.push({ name, ok, detail }); console.error(`${ok ? "ok" : "FAIL"} ${name}: ${detail}`); };

async function watchPage(page, tag) {
  page.on("console", (m) => {
    if (m.type() === "error" && !m.text().startsWith("[Report Only]") && !m.text().includes("report-only"))
      results.consoleErrors.push(`${tag}: ${m.text()}`);
  });
  page.on("requestfailed", (r) => { if (new URL(r.url()).origin === new URL(page.url()).origin) results.failedRequests.push(`${tag}: ${r.url()}`); });
  page.on("response", (r) => { if (r.url().startsWith(URL_BASE) && r.status() >= 400) results.failedRequests.push(`${tag}: ${r.status()} ${r.url()}`); });
}

function checkOverflow(page, tag) {
  return page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    vw: window.innerWidth,
  })).then(({ sw, vw }) => {
    if (sw > vw + 1) results.overflow.push(`${tag}: scrollWidth ${sw} > viewport ${vw}`);
  });
}

async function spinAndWait(page, tag) {
  const before = await page.locator("[data-wheelsvg] g.wheelspin").getAttribute("transform");
  await page.locator("[data-jtbd-action='start']").click({ force: true });
  await page.waitForFunction(
    (b) => {
      const g = document.querySelector("[data-wheelsvg] g.wheelspin");
      return g && g.getAttribute("transform") !== b && document.querySelector("[data-state='winner'], [data-state='ready']");
    },
    before,
    { timeout: 15000 },
  );
  await page.waitForSelector("[data-winner]", { timeout: 15000 });
  const winner = (await page.locator("[data-winner]").textContent())?.trim() || "";
  if (!winner) throw new Error("no winner shown");
  note(`${tag} spin`, true, `winner "${winner}"`);
  return winner;
}

async function coreEntriesFlow(page, tag, fillText) {
  // Load entries, spin, exercise every control in the result.
  if (fillText) {
    await page.locator("[data-entries]").fill(fillText);
  }
  const count = await page.locator("[data-entry-row]").first().textContent();
  note(`${tag} entry count`, /\d/.test(count || ""), (count || "").trim());
  const winner = await spinAndWait(page, tag);
  const winnerVisible = winner.length > 0;
  note(`${tag} winner shown`, winnerVisible, winner);

  // Spin again (play control toggles), then remove winner.
  await page.locator(".overlay").getByRole("button", { name: /again/i }).click();
  await page.waitForSelector("[data-winner]", { timeout: 15000 });
  await page.locator("[data-remove-winner]").click();
  await page.waitForFunction(() => !document.querySelector("[data-winner]"), null, { timeout: 5000 });
  note(`${tag} remove winner`, true, "winner removed, wheel rebuilt");

  // Eliminate mode: "remove the winner" selected, spin, the pool shrinks by one.
  const counts = page.locator("[data-entry-count]");
  const afterSpin = page.locator("[data-tool-input='mode']");
  await afterSpin.selectOption("remove-winner");
  const before = await counts.first().textContent();
  await spinAndWait(page, tag);
  const after = await counts.first().textContent();
  note(`${tag} eliminate`, before !== after, `${(before || "").trim()} -> ${(after || "").trim()}`);

  // Count mode: every spin counts the win into the status line.
  await afterSpin.selectOption("count");
  const w2 = await spinAndWait(page, tag);
  const st = (await page.locator("#statusLine").textContent())?.trim() || "";
  note(`${tag} count win`, new RegExp(w2.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(st) && /\d/.test(st), st.slice(0, 60));
  await afterSpin.selectOption("normal");

  // Download the result.
  const [dl] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("[data-download-result]").click(),
  ]);
  const fp = await dl.path();
  const head = readFileSync(fp).subarray(0, 40).toString();
  const bytes = readFileSync(fp).length;
  const okDl = head.startsWith("Result:") && bytes > 20;
  results.downloads.push({ name: `${tag} txt`, ok: okDl, type: head.split("\n")[0].trim(), bytes });
  note(`${tag} download`, okDl, `${bytes}B, "${head.split("\n")[0]}"`);

  // Share: copy link, then load it in a fresh page and check the state restores.
  // Share: copy link, then load it in a fresh page and check the state restores.
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});
  await page.locator("a[href='#share']").click();
  const statusText = (await page.locator("#statusLine").textContent())?.trim() || "";
  let link = "";
  try {
    link = await page.evaluate(() => navigator.clipboard.readText());
  } catch {
    link = "";
  }
  if (!link.startsWith("http") && statusText.startsWith("http")) link = statusText;
  const restored = await page.context().newPage();
  await restored.goto(link, { waitUntil: "networkidle" });
  const restoredVal = await restored.locator("[data-entries]").inputValue();
  const okShare = link.includes("?m=entries") && restoredVal.length > 0 && restoredVal === (fillText ?? restoredVal);
  results.share = { ok: results.share.ok || okShare };
  note(`${tag} share round trip`, okShare, `${link.slice(0, 80)} (${restoredVal.length} chars restored)`);
  await restored.close();

  // Range mode (where the tool has both tabs).
  const tabs = page.locator("[role='tab']");
  if ((await tabs.count()) === 2) {
    await tabs.nth(1).click();
    await page.locator("[data-min]").fill("7");
    await page.locator("[data-max]").fill("12");
    await spinAndWait(page, tag);
    const w = (await page.locator("[data-winner]").textContent())?.trim() || "";
    note(`${tag} range spin`, /^[7-9]|1[0-2]$/.test(w), `winner ${w} in 7..12`);
    await tabs.nth(0).click();
  }
}

async function main() {
  const browser = BROWSER === "webkit" ? await webkit.launch() : await chromium.launch();

  if (BROWSER === "chromium") {
    // --- Real input FIRST: the whole short story into the home wheel. ---
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await watchPage(page, "real");
    const t0 = Date.now();
    await page.goto(`${URL_BASE}/`, { waitUntil: "networkidle" });
    const story = readFileSync(path.join(process.cwd(), FIX_DIR, "gift-of-the-magi.txt"), "utf8");
    await page.locator("[data-entries]").fill(story);
    const poolLine = await page.locator("[data-entry-row]").first().textContent();
    const poolN = Number((poolLine.match(/\d+/) || ["0"])[0]);
    results.realInput.push({
      tool: "wheel-spinner",
      fixtures: ["text-gift-of-the-magi"],
      ok: poolN > 0,
      finished: true,
      seconds: Math.round((Date.now() - t0) / 1000),
      detail: `${poolN} entries parsed from 2,065-word story`,
    });
    if (poolN <= 0) { console.error("FAIL real input parsed no entries"); }
    await coreEntriesFlow(page, "real", null); // entries already loaded
    // First screen: inputs, primary, result reachable without leaving the view.
    const screen = await page.evaluate(() => {
      const el = document.querySelector("[data-jtbd-action='start']");
      const r = el?.getBoundingClientRect();
      return { inView: !!r && r.top >= 0 && r.bottom <= window.innerHeight + 200, inner: window.innerHeight };
    });
    note("real first screen", screen.inView, `start button rect in view ${screen.inView}`);
    await checkOverflow(page, "real-desktop");
    await ctx.close();

    // --- Contact form against the Worker. ---
    const cpage = await (await browser.newContext()).newPage();
    await watchPage(cpage, "contact");
    await cpage.goto(`${URL_BASE}/contact/`, { waitUntil: "networkidle" });
    await cpage.locator("input[type='email']").fill("verify@example.com");
    await cpage.locator("textarea[name='message']").fill("verify-live test message");
    await cpage.locator("[data-shipsite-contact] button[type='submit']").click();
    const status = await cpage.locator("[data-shipsite-status]").textContent();
    const okContact = /stored|sent|thank/i.test(status || "") && !/fail|error/i.test(status || "");
    note("contact form", okContact, (status || "").trim().slice(0, 60));
    await cpage.context().close();

    // --- The other tool pages, quick core pass each. ---
    for (const route of ["/random-number-wheel/", "/random-name-picker/", "/random-team-generator/", "/wheels/yes-no/"]) {
      const p2 = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
      await watchPage(p2, route);
      await p2.goto(`${URL_BASE}${route}`, { waitUntil: "networkidle" });
      const hasTool = await p2.locator("[data-tool]").count();
      if (!hasTool) { note(route, false, "no tool on page"); await p2.context().close(); continue; }
      const tabs = p2.locator("[role='tab']");
      if ((await tabs.count()) === 2) await tabs.nth(1).click(); // number wheel: range first
      try { await spinAndWait(p2, route); note(route, true, "spun a winner"); }
      catch (e) { note(route, false, String(e).slice(0, 80)); }
      await checkOverflow(p2, route);
      await p2.context().close();
    }

    // --- Phone context, no WebGPU, touch. ---
    const phone = await browser.newContext({
      viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    });
    await phone.addInitScript(() => { delete Navigator.prototype.gpu; });
    const pp = await phone.newPage();
    await watchPage(pp, "phone");
    await pp.goto(`${URL_BASE}/`, { waitUntil: "networkidle" });
    const toolVisible = await pp.locator("[data-tool]").first().evaluate((el) => {
      const r = el.getBoundingClientRect();
      return r.top < window.innerHeight && r.height > 100;
    });
    note("phone tool first screen", toolVisible, "wheel visible without scrolling");
    await spinAndWait(pp, "phone");
    await checkOverflow(pp, "phone");
    await phone.close();
  }

  // --- WebKit pass: core flow. ---
  const wctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const wp = await wctx.newPage();
  await watchPage(wp, "webkit");
  await wp.goto(`${URL_BASE}/`, { waitUntil: "networkidle" });
  await wp.locator("[data-entries]").fill("Antwerp\nBruges\nGhent\nLeuven");
  await spinAndWait(wp, "webkit");
  const [dl] = await Promise.all([wp.waitForEvent("download"), wp.locator("[data-download-result]").click()]);
  const bytes = readFileSync(await dl.path()).length;
  results.downloads.push({ name: "webkit txt", ok: bytes > 20, type: "text/plain", bytes });
  await checkOverflow(wp, "webkit");
  await wctx.close();

  await browser.close();

  const ok =
    results.controls.every((c) => c.ok) &&
    results.downloads.every((d) => d.ok) &&
    results.realInput.every((r) => r.ok) &&
    results.share.ok &&
    results.overflow.length === 0 &&
    results.consoleErrors.length === 0 &&
    results.failedRequests.length === 0;
  console.log("VERIFY_LIVE " + JSON.stringify({
    controls: results.controls,
    downloads: results.downloads,
    share: results.share,
    realInput: results.realInput,
    overflow: results.overflow,
    consoleErrors: results.consoleErrors,
    failedRequests: results.failedRequests,
  }));
  process.exit(ok ? 0 : 1);
}

main().catch((e) => { console.error("VERIFY_LIVE crashed:", e); process.exit(1); });
