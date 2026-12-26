// Proof in a real browser of the monthly High questions and the page "Your questions": the page as built for the preview, the real server code,
// a stand-in AI. With the backend's lab up, the count is the real SQL on Postgres 16.
//   in comfhutt-backend:  SPEED=0 node --import tsx scripts/buyer-agent/joined.ts       (HIGH_REST, HIGH_KEY for the lab: see its head)
//   in apps/crux:         ACCOUNT_URL=http://127.0.0.1:4597 PREVIEW_DATA=<empty folder> PREVIEW_WORDS=<empty folder> scripts/preview/start.sh
//   node apps/crux/scripts/proof/usage.mjs [folder for the pictures]
import { createRequire } from "node:module";
import { join } from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const SITE = process.env.SITE ?? "http://crux.localhost:4601", AGENT = process.env.AGENT_URL ?? "http://127.0.0.1:4597", SHOTS = process.argv[2];

let failed = 0;
const check = (name, ok, more = "") => { if (!ok) failed++; console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : ` ${more}`}`); };
const dev = async (path) => (await fetch(`${AGENT}/dev/${path}`)).json();
const months = (account, guest) => Promise.all([["", account], ["_guest", guest]].map(([end, n]) => dev(`switch?key=chat.high_per_month${end}${n === null ? "" : `&value=${n}`}`)));
const W = {
  en: { effort: "Effort", high: "High", medium: "Medium", page: "Your questions", menu: "Open menu", left: /^(\d+) questions? left today/, month: /^(\d+) High questions? left this month/, gone: /^No High questions left until 1 \w+ \d{4}\. Medium is chosen\./, none: "None left this month", signIn: "Sign in to use it", away: "CRUX could not read your count", monthAway: "could not be read just now. You can still use High", server: "This answer was written with Medium" },
  gu: { effort: "જવાબની રીત", high: "ઊંડાણથી", medium: "મધ્યમ", page: "તમારા પ્રશ્નો", menu: "મેનુ ખોલો", left: /^(\d+) પ્રશ્નો? આજે/, month: /^(\d+) “ઊંડાણથી” પ્રશ્નો? આ મહિને/, gone: /સુધી “ઊંડાણથી” પ્રશ્ન બાકી નથી\. “મધ્યમ” પસંદ છે/, none: "આ મહિને બાકી નથી", signIn: "વાપરવા માટે સાઇન ઇન કરો", away: "તમારી ગણતરી હમણાં વાંચી શકાઈ નથી", monthAway: "ગણતરી હમણાં વાંચી શકાઈ નથી", server: "આ જવાબ “મધ્યમ” રીતે લખ્યો છે" },
};
/** New words each time: the server gives a question it has answered before again, for free. */
const fresh = () => `What should our family of ${3 + Math.floor(Math.random() * 1e6)} think about?`;

const browser = await chromium.launch();
async function open(width, height, lang, user = null) {
  const phone = width < 600;
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: phone, isMobile: phone, locale: lang === "gu" ? "gu-IN" : "en-IN", reducedMotion: "reduce" });
  if (user) await signIn(context, user);
  const page = await context.newPage(), sent = [];
  page.setDefaultTimeout(15_000);
  page.on("request", (r) => { if (/\/ask\?v=2/.test(r.url()) && r.method() === "POST") sent.push(r.postDataJSON()); });
  const t = W[lang], tag = `${width} ${lang}${user ? " signed in" : ""}`;
  const picker = (level) => page.getByRole("button", { name: `${t.effort}: ${level}`, exact: true });
  const finished = async () => { await page.locator("textarea[name=message]").waitFor(); await page.getByRole("button", { name: lang === "gu" ? /બીજી વાર|ફરી પ્રયત્ન/ : "Try again" }).last().waitFor(); };
  return {
    page, context, sent, t, picker, finished,
    said: (name, ...rest) => check(`${tag}: ${name}`, ...rest),
    shot: async (name) => { if (!SHOTS) return; await page.locator("text=All pages").evaluateAll((all) => all.forEach((x) => { (x.closest("a") ?? x).style.display = "none"; })); await page.waitForTimeout(450); await page.screenshot({ path: join(SHOTS, `${name}-${lang}-${width}${user ? "-signed-in" : ""}.png`) }); },
    ask: async (text) => { const box = page.locator("textarea[name=message]"); await box.fill(text); await box.press("Enter"); await finished(); },
    /** The two numbers on the page; null where there is none. */
    numbers: async () => { const all = await page.locator("h2").allTextContents(), n = (r) => { const m = all.map((x) => r.exec(x.trim())).find(Boolean); return m ? Number(m[1]) : null; }; return [n(t.left), n(t.month)]; },
    choose: async (level) => { await page.getByRole("button", { name: new RegExp(`^${t.effort}: `) }).click(); await page.getByRole("menuitemradio", { name: new RegExp(`^${level}`) }).click(); },
  };
}
/** An invented account of the preview (src/preview/account.ts), as its own switch leaves it. */
const signIn = (context, user) => context.addCookies([["crux_preview_account", user], ["__client_uat", String(Math.floor(Date.now() / 1000))]].map(([name, value]) => ({ name, value, url: SITE })));
const ready = (page) => page.locator("main [aria-busy=false] h2").first().waitFor();
const wide = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

/** A guest: full, one used, none left; the way from the menu, the list and back; the older page; the server away. */
async function guest(width, height, lang) {
  await dev("high?away=0");
  const u = await open(width, height, lang), { page, said, t } = u;
  await page.goto(`${SITE}/ask/usage`); await ready(page);
  said("full before the first question", JSON.stringify(await u.numbers()) === "[10,2]", JSON.stringify(await u.numbers()));
  said("nothing wider than the screen", await wide(page));
  await u.shot("page-1-full");
  await page.goto(`${SITE}/p/901`);
  await u.choose(t.high); await u.ask(fresh());
  said("the question went with High", u.sent[0].effort === "high");
  // Through the list of levels, and back to the same conversation.
  await u.picker(t.high).click(); await page.getByRole("menuitem", { name: t.page }).click(); await ready(page);
  said("the list of levels leads to the page, which shows one High and two questions used", page.url().endsWith("/ask/usage") && JSON.stringify(await u.numbers()) === "[8,1]", JSON.stringify(await u.numbers()));
  await u.shot("page-3-last-one");
  await page.goBack(); await u.finished();
  said("and back, with the conversation still there", (await page.getByText(u.sent[0].message).count()) > 0);
  await u.ask(fresh());
  await page.getByText(t.gone).waitFor();
  said("the last one used: one plain line, and Medium is chosen", (await u.picker(t.medium).count()) === 1);
  await u.picker(t.medium).click();
  const high = page.getByRole("menuitemradio", { name: new RegExp(`^${t.high}`) });
  said("High says none is left and cannot be chosen", (await high.textContent()).includes(t.none) && (await high.getAttribute("aria-disabled")) === "true");
  const list = await page.getByRole("menu").boundingBox(); said("the list fits the screen", list.x >= 0 && list.x + list.width <= width && list.y >= 0);
  await u.shot("picker-none-left");
  await high.click({ force: true }); said("a press on it does nothing", (await page.getByRole("menu").count()) === 1); await page.keyboard.press("Escape");
  await u.ask(fresh()); said("the next question goes with Medium", u.sent[2].effort === undefined);
  // A page that does not know: the same pass, still asking for High.
  const pass = await page.evaluate(() => JSON.parse(localStorage.getItem("crux-pass")).pass);
  const older = await (await fetch(`${AGENT}/api/cgm21/public/ask`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message: lang === "gu" ? `અમારા ${Math.floor(Math.random() * 1e6)} લોકોના પરિવારે શું વિચારવું જોઈએ?` : fresh(), effort: "high", visitor: pass }) })).text();
  said("an older page that still asks for High gets Medium and is told", older.includes(t.server) && /"used":"medium"/.test(older), older.slice(-600));
  // From the menu. On a phone it is a drawer.
  await page.goto(`${SITE}/ask`);
  if (width < 1024) await page.getByRole("button", { name: t.menu }).first().click();
  await page.locator("nav").getByRole("button", { name: t.page }).filter({ visible: true }).click(); await ready(page);
  said("the menu leads to the page: none left this month", (await u.numbers())[1] === 0); await u.shot("page-4-none-left-this-month");
  await dev("high?away=1"); await page.reload(); await ready(page);
  said("the database away: this copy of the server still knows that none is left", (await u.numbers())[1] === 0);
  await dev("high?away=0"); await page.waitForTimeout(5_500); // The server leaves a failed database alone for five seconds.
  await page.route("**/ask/usage", (r) => (r.request().method() === "POST" ? r.abort() : r.continue())); await page.reload(); await page.getByText(t.away).waitFor();
  said("the server away: said plainly, with a way to try again and no number", (await page.locator("main").textContent()).match(/\d/) === null); await u.shot("page-5-server-away");
  await page.unroute("**/ask/usage"); await page.locator("main button").filter({ visible: true }).last().click(); await ready(page); said("trying again brings the numbers back", (await u.numbers())[1] === 0);
  await u.context.close();
}
async function account(width, height, lang) {
  await dev("high?away=0");
  const user = `member-${Math.floor(Math.random() * 1e12)}`; // nobody has used anything under this name
  const u = await open(width, height, lang, user), { page, said, t } = u;
  await page.goto(`${SITE}/ask/usage`); await ready(page);
  const before = await u.numbers(); said("an account has its own number", before[1] === 10, JSON.stringify(before));
  await page.goto(`${SITE}/p/901`); await u.choose(t.high);
  for (let i = 0; i < 5; i++) await u.ask(fresh());
  await page.goto(`${SITE}/ask/usage`); await ready(page);
  const after = await u.numbers(); said("half used, and the day is at zero", JSON.stringify(after) === "[0,5]", JSON.stringify(after)); await u.shot("page-2-half");
  // The same account on another device: no pass, no memory, the same month.
  const other = await open(width, height, lang, user); await other.page.goto(`${SITE}/ask/usage`); await ready(other.page);
  said("on another device the month is the same", (await other.numbers())[1] === 5, JSON.stringify(await other.numbers())); await other.context.close(); await u.context.close();
}
async function limitMessage() {
  await dev("switch?key=chat.free_per_day&value=1");
  const u = await open(390, 844, "en"); await u.page.goto(`${SITE}/p/901`); await u.ask(fresh()); await u.ask(fresh());
  const panel = u.page.getByRole("region", { name: "Free questions for today" }); await panel.getByRole("link", { name: "Your questions" }).click(); await ready(u.page);
  u.said("the message at the limit leads to the page: none left today", (await u.numbers())[0] === 0); await u.shot("page-7-none-left-today"); await dev("switch?key=chat.free_per_day"); await u.context.close();
}
async function others() {
  await dev("high?away=1"); const c = await open(390, 844, "en", `member-${Math.floor(Math.random() * 1e12)}`); await c.page.goto(`${SITE}/ask/usage`); await ready(c.page);
  c.said("the database away, somebody it has not seen: today's number stands, the month is said to be unknown", (await c.page.getByText(c.t.monthAway).count()) === 1 && JSON.stringify(await c.numbers()) === "[10,null]"); await c.shot("page-6-month-away");
  await c.page.goto(`${SITE}/p/901`); await c.choose(c.t.high); await c.ask(fresh()); c.said("and High still answers", (await c.page.getByText(c.t.gone).count()) === 0 && c.sent[0].effort === "high");
  await c.page.goto(`${SITE}/ask/usage`); await ready(c.page); await dev("high?away=0"); await c.page.locator("h2").filter({ hasText: /9 High/ }).waitFor(); c.said("back again: the page finds out by itself", true);
  c.said("back again: that answer is counted", JSON.stringify(await c.numbers()) === "[8,9]", JSON.stringify(await c.numbers())); await c.context.close();
  await months(10, 0); const a = await open(390, 844, "en"); await a.page.goto(`${SITE}/ask/usage`); await ready(a.page);
  a.said("guests at 0: High asks them to sign in, no number", (await a.page.getByText("High is for people who are signed in").count()) === 1 && (await a.numbers())[1] === null); await a.shot("page-8-guests-sign-in"); await a.context.close();
  await months(null, null); const b = await open(390, 844, "en"); await b.page.goto(`${SITE}/ask/usage`); await ready(b.page);
  b.said("no monthly number: no monthly part", !(await b.page.locator("main").textContent()).match(/month/)); await b.shot("page-9-no-monthly-number"); await b.context.close();
}
const parts = { guests: [() => guest(390, 844, "en"), () => guest(360, 740, "gu"), () => guest(1280, 800, "en")], accounts: [() => account(390, 844, "en"), () => account(360, 740, "gu"), () => account(1280, 800, "en")], rest: [limitMessage, others] };
await months(10, 2);
for (const [name, steps] of Object.entries(parts)) if (!process.env.ONLY || process.env.ONLY === name) for (const step of steps) try { await step(); } catch (error) { failed++; console.log(`FAIL stopped in ${name}: ${error.message.split("\n").slice(0, 7).join(" | ")}`); }
await months(null, null); await dev("high?away=0");
await browser.close();
console.log(failed ? `${failed} failed` : "all passed");
process.exit(failed ? 1 : 0);
