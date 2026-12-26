// Proof in a real browser that the website obeys what staff switched: the page as built for the preview, the real server code, a stand-in AI.
//   in comfhutt-backend:  SPEED=0 node --import tsx scripts/buyer-agent/joined.ts
//   in apps/crux:         scripts/preview/start.sh
//   node apps/crux/scripts/proof/levels.mjs [folder for the pictures]
import { createRequire } from "node:module";
import { join } from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const SITE = process.env.SITE ?? "http://crux.localhost:4601", AGENT = process.env.AGENT_URL ?? "http://127.0.0.1:4597", SHOTS = process.argv[2];

let failed = 0;
const check = (name, ok, more = "") => { if (!ok) failed++; console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : ` ${more}`}`); };
const staff = async (key, on) => (await fetch(`${AGENT}/dev/switch?key=${key}${on === undefined ? "" : `&on=${on ? 1 : 0}`}`)).json();
const reset = () => Promise.all(["chat.enabled", "chat.effort.instant", "chat.effort.medium", "chat.effort.high"].map((key) => staff(key)));
const TITLE = { en: "Effort", gu: "જવાબની રીત" }, HIGH = { en: "High", gu: "ઊંડાણથી" }, MEDIUM = { en: "Medium", gu: "મધ્યમ" }, RESTING = { en: "Resting for now", gu: "હમણાં માટે બંધ છે" };
/** New words each time: the server gives a question it has answered before again, for free. */
const fresh = () => `What should our family of ${3 + Math.floor(Math.random() * 1e6)} think about?`;

const browser = await chromium.launch();
async function run(size, width, height, lang) {
  await reset();
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: size === "phone", isMobile: size === "phone", locale: lang === "gu" ? "gu-IN" : "en-IN" });
  const page = await context.newPage();
  page.setDefaultTimeout(8_000);
  const reads = [], asked = [], ends = [];
  page.on("request", (r) => { if (r.url().endsWith("/crux/live")) reads.push(Date.now()); if (/\/ask\?v=2$/.test(r.url()) && r.method() === "POST") asked.push(r.postDataJSON()); });
  // The page lets go of the stream after the closing event, so it is read on its way to the page.
  await page.exposeFunction("answerEnded", (raw) => { ends.push(JSON.parse(raw)); });
  await page.addInitScript(() => {
    const real = window.fetch;
    window.fetch = async (...a) => {
      const r = await real(...a);
      if (!String(a[0]).endsWith("/ask?v=2") || !r.ok) return r;
      const words = new TextDecoder();
      let all = "", told = false;
      return new Response(r.body.pipeThrough(new TransformStream({ transform(part, on) {
        const end = /event: done\ndata: (.*)\n/.exec((all += words.decode(part, { stream: true })))?.[1];
        if (end && !told) { told = true; window.answerEnded(end); }
        on.enqueue(part);
      } })), { status: r.status, headers: r.headers });
    };
  });
  const said = (name, ...rest) => check(`${size} ${lang}: ${name}`, ...rest);
  const shot = (name) => SHOTS && page.screenshot({ path: join(SHOTS, `chat-${name}-${lang}-${size}.png`) });
  const picker = (level) => page.getByRole("button", { name: `${TITLE[lang]}: ${level[lang]}`, exact: true });
  const item = (level) => page.getByRole("menuitemradio", { name: new RegExp(`^${level[lang]}`) });
  const comeBack = () => page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  const answered = async (n) => { for (let i = 0; i < 80 && ends.length < n; i++) await page.waitForTimeout(100); return ends[n - 1]; };
  const ask = async (text) => { const box = page.locator("textarea[name=message]"); await box.fill(text); await box.press("Enter"); };

  await page.goto(`${SITE}/p/901`);
  await picker(MEDIUM).click();
  await item(HIGH).click();
  await picker(HIGH).waitFor();
  said("High can be chosen while it is on", true);
  said("one reading so far, for the notice and the levels", reads.length === 1, String(reads.length));

  // The fault of the founder: the page is open and offers High, staff switch it off.
  await staff("chat.effort.high", false);
  await ask(fresh());
  const first = await answered(1);
  said("the page still asked for High, and the server answered with Medium", asked[0].effort === "high" && first?.level?.used === "medium" && first.level.off === "high", JSON.stringify(first?.level));
  await page.getByText(lang === "en" ? "Answered with Medium. High is resting." : "“મધ્યમ” રીતે જવાબ આપ્યો. “ઊંડાણથી” હમણાં બંધ છે.").waitFor();
  said("the answer says so in one line", true);
  said("one free question was used, not two", first.allowance.left === first.allowance.per_day - 1, JSON.stringify(first.allowance));
  await picker(MEDIUM).waitFor();
  said("and the page has moved to Medium by itself", true);
  await page.getByText(/Medium\.|“મધ્યમ”/).last().scrollIntoViewIfNeeded();
  if (SHOTS) await page.waitForTimeout(4_000); // The lines come in softly.
  await shot("1-answer-says-so");

  await picker(MEDIUM).click();
  await item(HIGH).getByText(RESTING[lang]).waitFor();
  said("High is shown as resting, with no tick", (await item(HIGH).getAttribute("aria-disabled")) === "true" && (await item(HIGH).getAttribute("aria-checked")) === "false" && (await item(MEDIUM).getAttribute("aria-checked")) === "true");
  await page.waitForTimeout(300);
  await shot("2-high-resting");
  const list = await page.getByRole("menu").boundingBox();
  said("the list fits the screen", list.x >= 0 && list.x + list.width <= width);
  await item(HIGH).click({ force: true });
  said("a press on it does nothing", (await page.getByRole("menu").count()) === 1);
  await item(HIGH).focus(); await page.keyboard.press("Enter");
  said("nor does the keyboard", (await picker(HIGH).count()) === 0 && (await item(MEDIUM).getAttribute("aria-checked")) === "true");
  await page.keyboard.press("Escape");

  await ask(fresh());
  await answered(2);
  said("the next question is asked with Medium", asked[1].effort === undefined && ends[1].level.used === "medium" && ends[1].level.off === null, JSON.stringify([asked[1].effort, ends[1]?.level]));

  // On again: seen on coming back to the tab, and their own choice holds again. Never twice within ten seconds.
  await staff("chat.effort.high");
  const before = reads.length;
  for (let i = 0; i < 10; i++) await comeBack();
  said("ten returns within a moment are at most one reading", reads.length - before <= 1, String(reads.length - before));
  await page.waitForTimeout(Math.max(0, reads.at(-1) + 10_100 - Date.now()));
  await comeBack();
  await picker(HIGH).waitFor();
  said("on again: their own choice is back", true);

  // The whole chat.
  await staff("chat.enabled", false);
  await ask("What is carpet area?");
  await page.getByText(lang === "en" ? /The chat is resting for now/ : /ચેટ હમણાં બંધ છે/).waitFor();
  said("the chat off is said calmly", (await page.locator("textarea[name=message]").isEnabled()) && (await page.getByRole("button", { name: new RegExp(`^${TITLE[lang]}`) }).count()) === 0);
  await shot("3-chat-resting");
  await context.close();
}

/** The clock of the page is moved, so nobody waits for the minute. */
async function minute() {
  await reset();
  const page = await browser.newPage();
  await page.clock.install();
  let reads = 0;
  page.on("request", (r) => { if (r.url().endsWith("/crux/live")) reads++; });
  await page.goto(`${SITE}/ask`);
  await page.getByRole("button", { name: "Effort: Medium" }).waitFor();
  await staff("chat.effort.medium", false);
  await page.clock.runFor(55_000);
  check("nobody touches the page: no second reading before the minute", reads === 1, String(reads));
  await page.clock.runFor(6_000);
  await page.getByRole("button", { name: "Effort: Instant" }).waitFor();
  check("after a minute it knows by itself, and takes the lower level", reads === 2, String(reads));
  // The address fails: everything as before.
  await reset(); await staff("chat.effort.medium", false);
  const other = await browser.newPage();
  await other.route("**/crux/live", (route) => route.abort());
  await other.goto(`${SITE}/ask`);
  await other.getByRole("button", { name: "Effort: Medium" }).click();
  check("the address fails: every level is offered as before", (await other.locator("[role=menuitemradio][aria-disabled]").count()) === 0);
}
try {
  await run("desktop", 1280, 800, "en");
  await run("phone", 360, 740, "en");
  await run("phone", 360, 740, "gu");
  await minute();
} catch (error) { failed++; console.log(`FAIL stopped: ${error.message.split("\n").slice(0, 6).join(" | ")}`); }
await reset();
await browser.close();
console.log(failed ? `${failed} failed` : "all passed");
process.exit(failed ? 1 : 0);
