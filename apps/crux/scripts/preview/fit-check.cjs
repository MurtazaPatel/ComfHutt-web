// Website and server together, in a real browser: the preview (start.sh) with AGENT_URL and ACCOUNT_URL set to the
// backend's scripts/buyer-agent/joined.ts. No real model, account or project.
//   NODE_PATH=$(npm root -g) node scripts/preview/fit-check.cjs <folder for pictures> [phone|desktop|waiting]
// `waiting` (server at SPEED=1) times one question at each level, side by side, and lists what the screen says meanwhile.
// Playwright is not a package of this repository; it is taken from the machine. Exits with 1 when a check fails.
// eslint-disable-next-line @typescript-eslint/no-require-imports -- only `require` finds the machine's own Playwright (NODE_PATH)
const { chromium } = require("playwright");

const SITE = process.env.PREVIEW_SITE || "http://crux.localhost:4601";
const [, , folder, only] = process.argv;
const SIZES = { phone: { width: 360, height: 740 }, desktop: { width: 1280, height: 860 } };
const failures = [];
const rows = [];
const check = (ok, what) => { if (!ok) { failures.push(what); console.log(`FAILED  ${what}`); } };

async function open(browser, size, account, lang = "en") {
  const context = await browser.newContext({ viewport: SIZES[size], deviceScaleFactor: 2, ...(size === "phone" ? { hasTouch: true, isMobile: true } : {}) });
  await context.addCookies([{ name: "crux-lang", value: lang, url: SITE }, ...(account ? [{ name: "crux_preview_account", value: account, url: SITE }, { name: "__client_uat", value: "1766600000", url: SITE }] : [])]);
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  page.on("pageerror", (error) => check(false, `${size} ${account ?? "guest"}: page error ${error.message.slice(0, 160)}`));
  return page;
}
const lastTurn = (page) => page.locator("ol[data-ask] > li").last();
const effortButton = (page) => page.locator('main button[aria-haspopup="menu"][aria-label*="ffort"], main button[aria-haspopup="menu"][aria-label*="મહેનત"]').last();

async function setEffort(page, level) {
  await effortButton(page).click();
  await page.getByRole("menuitemradio").nth(["instant", "medium", "high"].indexOf(level)).click();
}
/** Asks, and says when anything, the first words and the end were on the screen. */
async function ask(page, question, name) {
  const box = page.locator("textarea[name=message]");
  await box.fill(question);
  const before = await page.locator("ol[data-ask] > li").count();
  const began = Date.now();
  await box.press("Enter");
  await page.waitForFunction((count) => document.querySelectorAll("ol[data-ask] > li").length > count, before);
  await lastTurn(page).locator('[data-testid="waiting"], [data-testid="working-line"], [aria-relevant="additions"] p.break-words').first().waitFor();
  const sign = Date.now() - began;
  await lastTurn(page).locator('[aria-relevant="additions"] p.break-words').first().waitFor({ timeout: 30_000 });
  const firstLine = Date.now() - began;
  await lastTurn(page).getByRole("button", { name: /^(Copy|કૉપિ|કોપિ|નકલ)/ }).first().waitFor({ timeout: 60_000 });
  const end = Date.now() - began;
  const seen = await lastTurn(page).evaluate((turn) => ({ headings: [...turn.querySelectorAll("h3")].map((x) => x.textContent), words: turn.innerText.split(/\s+/).length, tables: turn.querySelectorAll("table").length, steps: turn.querySelectorAll("ol.list-decimal > li").length, bullets: turn.querySelectorAll("ul.list-disc > li").length, web: turn.querySelectorAll('a[rel~="nofollow"]').length, text: turn.innerText }));
  rows.push({ name, sign, firstLine, end, ...seen, text: undefined });
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check(wide <= 0, `${name}: the page is ${wide}px too wide`);
  check(!/could not be read|part of this answer/i.test(seen.text), `${name}: says that a part is missing`);
  return seen;
}
/** The whole last answer in one picture: the window is made as tall as the answer needs. */
async function shot(page, name, size) {
  const { width } = SIZES[size];
  const tall = await page.evaluate(() => { const turn = document.querySelector("ol[data-ask] > li:last-child"); return turn ? turn.scrollHeight + 330 : 0; });
  await page.setViewportSize({ width, height: Math.max(SIZES[size].height, Math.min(tall, 5200)) });
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${folder}/${size}-${name}.png` });
  await page.setViewportSize(SIZES[size]);
}

async function guest(browser, size) {
  const page = await open(browser, size, null);
  await page.goto(`${SITE}/p/901`, { waitUntil: "load" });
  const seen = {};
  for (const level of ["instant", "medium", "high"]) {
    await setEffort(page, level);
    seen[level] = await ask(page, "Will this be ready in time for my family?", `${size} guest ${level}`);
    await shot(page, `guest-${level}`, size);
  }
  check(seen.instant.words < seen.medium.words && seen.medium.words < seen.high.words, `${size}: the levels do not differ in length`);
  check(seen.high.headings.length >= 6 && seen.high.steps >= 3 && seen.high.bullets >= 10, `${size}: High has too few parts: ${seen.high.headings}`);
  await page.context().close();
}
async function member(browser, size) {
  const page = await open(browser, size, `new-${Date.now() % 1e9}${size.length}`);
  await page.goto(`${SITE}/ask`, { waitUntil: "load" });
  const dialog = page.locator("dialog.ask-questions[open]");
  await dialog.waitFor({ timeout: 30_000 });
  for (const at of [1, 1, 0, 3, 1]) {
    const third = await dialog.getByText("Question 3 of 5").count();
    await dialog.locator("[role=group] button").nth(at).click();
    if (third) await dialog.locator(".btn-crux").click(); // two answers fit here, so it does not move on by itself
    await page.waitForTimeout(150);
  }
  await page.screenshot({ path: `${folder}/${size}-question-5.png` });
  await dialog.getByRole("button", { name: "Done" }).click();
  await dialog.waitFor({ state: "detached" });

  await page.goto(`${SITE}/p/901`, { waitUntil: "load" });
  await setEffort(page, "instant");
  const quick = await ask(page, "When is possession?", `${size} member instant`);
  check(quick.headings.includes("What it means for you"), `${size}: Instant has no line for this person: ${quick.headings}`);
  await shot(page, "member-instant", size);
  await setEffort(page, "high");
  const full = await ask(page, "Compare VELORA MERIDIAN and The Grand Tamsin, and what about home loan rates?", `${size} member high, two projects, internet`);
  check(full.tables === 1, `${size}: ${full.tables} tables`);
  check(full.web >= 1, `${size}: no internet line`);
  check(full.headings.includes("What it means for you"), `${size}: High has no part for this person`);
  await shot(page, "member-high-compare", size);

  // The same chat, read back from the account.
  await page.waitForFunction(() => /\/ask\/chats\//.test(location.pathname) || document.querySelector('a[href^="/ask/chats/"], [data-chat]'), null, { timeout: 5000 }).catch(() => {});
  if (size === "phone") await page.locator("header button").first().click();
  await page.getByRole("button", { name: /When is possession/ }).first().click().catch(() => check(false, `${size}: the chat is not in the list`));
  await page.reload({ waitUntil: "load" });
  await page.locator("ol[data-ask] > li").nth(1).waitFor({ timeout: 20_000 }).catch(() => check(false, `${size}: the saved chat did not open at ${page.url()}`));
  const again = await lastTurn(page).evaluate((turn) => ({ headings: [...turn.querySelectorAll("h3")].map((x) => x.textContent), tables: turn.querySelectorAll("table").length, web: turn.querySelectorAll('a[rel~="nofollow"]').length }));
  check(again.tables === 1 && again.web === full.web && String(again.headings) === String(full.headings), `${size}: reopened it differs: ${JSON.stringify(again)} against ${JSON.stringify([full.headings, full.web])}`);
  await shot(page, "saved-chat-reopened", size);

  // Another chat, which looks back at the first one.
  await page.goto(`${SITE}/ask`, { waitUntil: "load" });
  await setEffort(page, "medium").catch(() => {});
  const back = await ask(page, "What did we say about possession last time?", `${size} member looks back`);
  check(/you asked: “When is possession\?”/.test(back.text), `${size}: the earlier chat was not found: ${back.text.slice(0, 300)}`);
  await shot(page, "looks-back", size);

  await page.goto(`${SITE}/ask/settings`, { waitUntil: "load" });
  await page.getByText("What CRUX knows about you").first().scrollIntoViewIfNeeded({ timeout: 15_000 });
  await page.setViewportSize({ width: SIZES[size].width, height: 2000 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${folder}/${size}-settings.png` });
  await page.context().close();
}
async function languages(browser, size) {
  const page = await open(browser, size, null);
  await page.goto(`${SITE}/p/902`, { waitUntil: "load" });
  const hindi = await ask(page, "यह घर कब तक मिलेगा? समझाइए", `${size} guest, Hindi question`);
  check(hindi.headings.length > 0 && hindi.headings.every((x) => /\p{Script=Devanagari}/u.test(x)), `${size}: Hindi headings: ${hindi.headings}`);
  await shot(page, "hindi", size);
  await page.context().close();
  const other = await open(browser, size, null, "gu");
  await other.goto(`${SITE}/p/902`, { waitUntil: "load" });
  const gujarati = await ask(other, "આ ઘર ક્યારે મળશે? સમજાવો", `${size} guest, Gujarati screen`);
  check(gujarati.headings.length > 0 && gujarati.headings.every((x) => /\p{Script=Gujarati}/u.test(x)), `${size}: Gujarati headings: ${gujarati.headings}`);
  await shot(other, "gujarati", size);
  await other.context().close();
}

/** What someone sees while they wait, looked at four times a second. */
async function waiting(browser) {
  const levels = ["instant", "medium", "high"];
  const all = await Promise.all(levels.map(async (level) => {
    const page = await open(browser, "phone", null);
    await page.goto(`${SITE}/p/901`, { waitUntil: "load", timeout: 60_000 });
    await setEffort(page, level);
    const box = page.locator("textarea[name=message]");
    await box.fill("Will this be ready in time for my family?");
    const before = await page.locator("ol[data-ask] > li").count();
    return { page, box, level, before };
  }));
  await Promise.all(all.map(async ({ page, box, level, before }) => {
    const began = Date.now(), at = () => ((Date.now() - began) / 1000).toFixed(1);
    const said = [];
    let first = null, second = null, end = null, still = 0, longest = 0, seen = "";
    await box.press("Enter");
    while (!end && Date.now() - began < 100_000) {
      const now = await page.evaluate((count) => {
        const turns = document.querySelectorAll("ol[data-ask] > li"), turn = turns.length > count ? turns[turns.length - 1] : null;
        return turn && { lines: turn.querySelectorAll('[aria-relevant="additions"] p.break-words').length, row: turn.querySelector('[data-testid="working-line"], [data-testid="waiting"]')?.textContent ?? "", done: [...turn.querySelectorAll("button")].some((x) => x.textContent === "Copy") };
      }, before);
      if (now) {
        if (now.row && now.row !== said.at(-1)?.replace(/^\S+ /, "")) said.push(`${at()}s ${now.row}`);
        if (now.lines > 0) first ??= at();
        if (now.lines > 1) second ??= at();
        if (now.done) end = at();
        const state = `${now.lines}${now.row}`;
        if (state !== seen) { longest = Math.max(longest, still ? Date.now() - still : 0); still = Date.now(); seen = state; }
      }
      if (level === "high" && said.length && !end && Math.abs(Date.now() - began - 15_000) < 140) await page.screenshot({ path: `${folder}/phone-high-after-15s.png` });
      await page.waitForTimeout(250);
    }
    check(first !== null && first < 2, `${level}: the first words took ${first}s`);
    check(end !== null, `${level}: it did not end`);
    console.log(`${level}: first line ${first}s, first line by the AI ${second}s, whole answer ${end}s, longest time with nothing new on screen ${(longest / 1000).toFixed(1)}s\n   ${said.join("\n   ")}`);
  }));
}

(async () => {
  const browser = await chromium.launch({ args: ["--host-resolver-rules=MAP crux.localhost 127.0.0.1", "--no-proxy-server"] });
  if (only === "waiting") await waiting(browser);
  else for (const size of Object.keys(SIZES).filter((name) => !only || name === only)) {
    for (const [name, run] of Object.entries({ guest, member, languages })) await run(browser, size).catch((error) => check(false, `${size} ${name}: ${error.message.slice(0, 260)}`));
  }
  await browser.close();
  if (rows.length) console.table(rows.map(({ headings, text: _text, ...row }) => ({ ...row, headings: headings.length })));
  console.log(failures.length ? `${failures.length} checks failed` : "All checks passed");
  process.exit(failures.length ? 1 : 0);
})();
