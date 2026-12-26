// Proof that a High answer is waited for: the real page and server code, a stand-in AI that thinks as long as the real one was measured to (68 s).
// As scripts/proof/usage.mjs, but the backend with SPEED=1. It takes about two minutes.
import { createRequire } from "node:module";
import { join } from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const SITE = process.env.SITE ?? "http://crux.localhost:4601", SHOTS = process.argv[2];
let failed = 0;
const check = (name, ok, more = "") => { if (!ok) failed++; console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : ` ${more}`}`); };
const browser = await chromium.launch();
async function run(lang, width, W) {
  const context = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2, locale: lang === "gu" ? "gu-IN" : "en-IN", isMobile: true, hasTouch: true });
  const page = await context.newPage(); page.setDefaultTimeout(200_000);
  await page.goto(`${SITE}/p/901`);
  await page.getByRole("button", { name: new RegExp(`^${W.effort}: `) }).click();
  const item = page.getByRole("menuitemradio", { name: new RegExp(`^${W.high}`) });
  check(`${lang}: the picker says one to two minutes`, (await item.textContent()).includes(W.picker)); await item.click();
  const box = page.locator("textarea[name=message]"), t0 = Date.now(), at = () => (Date.now() - t0) / 1000;
  await box.fill(W.ask); await box.press("Enter");
  await page.getByTestId("record-facts").waitFor(); const facts = at();
  check(`${lang}: the facts are there at once (${facts.toFixed(1)} s)`, facts < 4);
  await page.getByText(W.wait).first().waitFor(); check(`${lang}: the line says one to two minutes (after ${at().toFixed(0)} s)`, at() < 15);
  const heard = new Set(); const look = setInterval(() => void page.getByTestId("working-line").first().textContent().then((x) => heard.add(x)).catch(() => {}), 1_000);
  await page.waitForTimeout(30_000 - Math.min(30_000, at() * 1000)); if (SHOTS) await page.screenshot({ path: join(SHOTS, `wait-30-seconds-${lang}-${width}.png`) });
  await page.getByRole("button", { name: W.again }).last().waitFor(); clearInterval(look); const end = at();
  check(`${lang}: the whole answer came, after ${end.toFixed(0)} s`, end > 68 && (await page.getByText(W.failed).count()) === 0);
  console.log(`     ${lang}: said while waiting: ${[...heard].filter(Boolean).join(" | ")}`);
  await context.close();
}
await Promise.all([
  run("en", 390, { effort: "Effort", high: "High", picker: "Takes one to two minutes", wait: "High takes one to two minutes", again: "Try again", failed: /took too long|connection was cut/, ask: `Is this a good place for our family of ${Math.floor(Math.random() * 1e6)}, and what worries you?` }),
  run("gu", 360, { effort: "જવાબની રીત", high: "ઊંડાણથી", picker: "એકથી બે મિનિટ", wait: "એકથી બે મિનિટ", again: "ફરી પ્રયત્ન કરો", failed: /બહુ વાર લાગી/, ask: `અમારા ${Math.floor(Math.random() * 1e6)} લોકોના પરિવાર માટે આ કેવું છે અને ચિંતા શું છે?` }),
]).catch((error) => { failed++; console.log(`FAIL stopped: ${error.message.split("\n").slice(0, 5).join(" | ")}`); });
await browser.close();
console.log(failed ? `${failed} failed` : "all passed");
process.exit(failed ? 1 : 0);
