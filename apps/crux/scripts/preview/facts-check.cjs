// The box "From the records, while I think it through", in a real browser against the real server code with the stand-in AI.
// Start both as fit-check.cjs says, the server at SPEED=1 (34 s of silence on High, as measured). All cases run side by side, in about 75 s.
//   NODE_PATH=$(npm root -g) node scripts/preview/facts-check.cjs <folder for pictures>
// It times the box and the answer, and watches ten times a second that nothing already on the page moves. Exits with 1 when a check fails.
// eslint-disable-next-line @typescript-eslint/no-require-imports -- only `require` finds the machine's own Playwright (NODE_PATH)
const { chromium } = require("playwright");

const SITE = process.env.PREVIEW_SITE || "http://crux.localhost:4601";
const [, , folder] = process.argv;
const SIZES = { phone: { width: 360, height: 740 }, desktop: { width: 1280, height: 860 } };
const failures = [], rows = [];
const check = (ok, what) => { if (!ok) { failures.push(what); console.log(`FAILED  ${what}`); } };
const lastTurn = (page) => page.locator("ol[data-ask] > li").last();
const OPEN = "We are a couple in our fifties, what matters here?";

async function open(browser, size, account, lang) {
  const context = await browser.newContext({ viewport: SIZES[size], deviceScaleFactor: 2, ...(size === "phone" ? { hasTouch: true, isMobile: true } : {}) });
  await context.addCookies([{ name: "crux-lang", value: lang, url: SITE }, ...(account ? [{ name: "crux_preview_account", value: account, url: SITE }, { name: "__client_uat", value: "1766600000", url: SITE }] : [])]);
  const page = await context.newPage();
  page.setDefaultTimeout(30_000);
  page.on("pageerror", (error) => check(false, `${size} ${account ?? "guest"}: page error ${error.message.slice(0, 160)}`));
  return page;
}
async function press(page, question, level) {
  await page.locator('main button[aria-haspopup="menu"][aria-controls]').filter({ hasText: /^(Instant|Medium|High|ઝડપી|મધ્યમ|ઊંડાણથી)/ }).last().click();
  await page.getByRole("menuitemradio").nth(["instant", "medium", "high"].indexOf(level)).click();
  const box = page.locator("textarea[name=message]"), before = await page.locator("ol[data-ask] > li").count();
  await box.fill(question);
  await box.press("Enter");
  const began = Date.now();
  await page.waitForFunction((count) => document.querySelectorAll("ol[data-ask] > li").length > count, before);
  return began;
}
/** What stands on the page now, measured from the top of the turn, so scrolling is no movement. */
const look = (page) => page.evaluate(() => {
  const turn = document.querySelector("ol[data-ask] > li:last-child"), top = turn.getBoundingClientRect().top, box = turn.querySelector('[data-testid="record-facts"]');
  const lines = [...turn.querySelectorAll('[aria-relevant="additions"] p.break-words')].filter((x) => !box?.contains(x));
  const after = box ? lines.filter((x) => box.compareDocumentPosition(x) & Node.DOCUMENT_POSITION_FOLLOWING) : lines;
  const r = box?.getBoundingClientRect();
  return { box: r ? [Math.round(r.top - top), Math.round(r.height)] : null, title: box?.querySelector("p")?.textContent ?? null, facts: box ? box.querySelectorAll("li").length : 0,
    lines: lines.length, after: after.length, tops: lines.map((x) => Math.round(x.getBoundingClientRect().top - top)), done: [...turn.querySelectorAll("button")].some((x) => /^(Copy|કૉપિ)/.test(x.textContent)),
    wide: document.documentElement.scrollWidth - document.documentElement.clientWidth };
});
async function shot(page, name, size, whole) {
  if (whole) { const tall = await lastTurn(page).evaluate((x) => x.scrollHeight + 330); await page.setViewportSize({ width: SIZES[size].width, height: Math.min(Math.max(SIZES[size].height, tall), 5200) }); await page.waitForTimeout(500); }
  await page.screenshot({ path: `${folder}/${size}-${name}.png` });
  if (whole) await page.setViewportSize(SIZES[size]);
}

async function answered(browser, { name, size, account = null, lang = "en", level = "high", project = "901", question = OPEN, expectBox = true, reopen = false }) {
  const page = await open(browser, size, account, lang), what = `${size} ${name}`;
  await page.goto(`${SITE}/p/${project}`, { waitUntil: "load", timeout: 90_000 });
  const began = await press(page, question, level), at = () => (Date.now() - began) / 1000;
  let first = null, ai = null, end = null, was = null, waiting = null, pictured = false;
  while (!end && at() < 110) {
    const now = await look(page);
    if (now.box && first === null) { first = at(); waiting = now.title; }
    // Its first moments are the usual soft entry, which slides a few pixels.
    if (now.box && was?.box && at() > first + 0.6) {
      check(now.box[0] === was.box[0] && now.box[1] === was.box[1], `${what}: the box moved from ${was.box} to ${now.box} at ${at().toFixed(1)}s`);
      was.tops.forEach((top, i) => check(now.tops[i] === top, `${what}: line ${i} moved from ${top} to ${now.tops[i]} at ${at().toFixed(1)}s`));
    }
    if (now.after > 0) ai ??= at();
    if (now.done) end = at();
    if (!pictured && now.box && at() > 4 && !now.after) { pictured = true; await shot(page, `${name}-waiting`, size, false); }
    check(now.wide <= 0, `${what}: the page is ${now.wide}px too wide`);
    was = now;
    await page.waitForTimeout(100);
  }
  check(end !== null, `${what}: it did not end`);
  check(Boolean(was.box) === expectBox, `${what}: ${expectBox ? "no box" : "a box that should not be there"}`);
  if (expectBox) {
    check(first < 2, `${what}: the box took ${first}s`);
    check(waiting !== was.title, `${what}: the title still speaks of waiting: ${was.title}`);
  }
  rows.push({ case: what, level, facts: was.facts, "box, s": first?.toFixed(1), "first AI line, s": ai?.toFixed(1), "whole answer, s": end?.toFixed(1), title: waiting });
  await shot(page, name, size, true);
  if (reopen) {
    const texts = () => lastTurn(page).locator('[data-testid="record-facts"]').innerText();
    const before = await texts();
    await page.waitForFunction(() => /\/ask\/chats\//.test(location.pathname) || document.querySelector('a[href^="/ask/chats/"]'), null, { timeout: 8000 }).catch(() => {});
    if (size === "phone") await page.locator("header button").first().click();
    await page.getByRole("button", { name: new RegExp(question.slice(0, 20)) }).first().click();
    await page.reload({ waitUntil: "load" });
    await page.locator('ol[data-ask] [data-testid="record-facts"]').first().waitFor().catch(() => check(false, `${what}: reopened, the box is gone`));
    check((await texts().catch(() => "")) === before, `${what}: reopened, the box differs`);
    await shot(page, `${name}-reopened`, size, true);
  }
  await page.context().close();
}
/** Pressing Stop, and an AI that fails: the box stays and the page says what happened. */
async function cut(browser, size) {
  const page = await open(browser, size, null, "en");
  await page.goto(`${SITE}/p/902`, { waitUntil: "load", timeout: 90_000 });
  await press(page, "Our parents will visit often, what matters here?", "high");
  await lastTurn(page).getByTestId("record-facts").waitFor();
  await page.waitForTimeout(800);
  const held = await look(page);
  await page.getByRole("button", { name: "Stop" }).click();
  await lastTurn(page).getByText("Stopped before an answer arrived.").waitFor();
  const now = await look(page);
  check(now.title === "From the records" && now.box[0] === held.box[0], `${size} stopped: ${JSON.stringify(now)} after ${JSON.stringify(held)}`);
  await shot(page, "stopped", size, false);
  await press(page, "Will older visitors manage here? failme", "high");
  await lastTurn(page).getByText(/AI writer is slow right now/).waitFor({ timeout: 60_000 });
  await shot(page, "ai-failed", size, true);
  await page.context().close();
}

(async () => {
  const browser = await chromium.launch({ args: ["--host-resolver-rules=MAP crux.localhost 127.0.0.1", "--no-proxy-server"] });
  const member = Date.now() % 1e9;
  const jobs = {
    "phone guest-high": () => answered(browser, { name: "guest-high", size: "phone" }),
    "desktop guest-high": () => answered(browser, { name: "guest-high", size: "desktop", question: "We are a couple in our fifties, what matters for us?" }),
    "phone member-high": () => answered(browser, { name: "member-high", size: "phone", account: `member-${member}1`, project: "903", reopen: true }),
    "desktop member-compare": () => answered(browser, { name: "member-compare", size: "desktop", account: `member-${member}2`, question: "Compare VELORA MERIDIAN and The Grand Tamsin for our family", reopen: true }),
    "phone gujarati": () => answered(browser, { name: "gujarati", size: "phone", lang: "gu", question: "અમે પચાસની ઉંમરના છીએ, આ ઘર અમારા માટે કેવું રહેશે?" }),
    "phone record-line": () => answered(browser, { name: "record-line", size: "phone", question: "Will this be ready in time for my family?" }),
    // The server answers at most eight questions at once from one address, so the short cases below take their turn.
    "phone medium": () => answered(browser, { name: "guest-medium", size: "phone", level: "medium" }),
    "desktop medium, nothing to add": () => answered(browser, { name: "medium-no-box", size: "desktop", level: "medium", question: "Will this be ready in time for us two?", expectBox: false }),
    "phone cut": () => cut(browser, "phone"),
  };
  const go = (names) => names.reduce((before, name) => before.then(() => jobs[name]().catch((error) => check(false, `${name}: ${error.message.slice(0, 300)}`))), Promise.resolve());
  const short = ["phone medium", "desktop medium, nothing to add", "phone cut"];
  await Promise.all([go(short), ...Object.keys(jobs).filter((name) => !short.includes(name)).map((name) => go([name]))]);
  await browser.close();
  console.table(rows);
  console.log(failures.length ? `${failures.length} checks failed` : "All checks passed");
  process.exit(failures.length ? 1 : 0);
})();
