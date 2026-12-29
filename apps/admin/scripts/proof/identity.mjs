// Proof in a real browser that our window makes room for the one of the sign-in service. jsdom does not know the browser's top layer.
//   ADMIN_PREVIEW=1 pnpm --filter @comfhutt/admin dev      (in another terminal)
//   node apps/admin/scripts/proof/identity.mjs [folder for the pictures]
// The page is the real one. The server's answers are invented here, and src/preview/clerk.tsx stands in for the sign-in service's window.
import { createRequire } from "node:module";
import { join } from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const SITE = process.env.SITE ?? "http://localhost:3003", SHOTS = process.argv[2];

const HINT = { clerk_error: { type: "forbidden", reason: "reverification-error", metadata: { reverification: { level: "first_factor", afterMinutes: 10 } } } };
const control = (over) => ({ key: "chat.effort.high", label: "High answers", help: "Off: a question asked with High gets the nearest level that is on.", kind: "switch", unit: null, min: null, max: null, wired: true, write: "controls.write", value: true, from: "staff", ignored: false, server_value: true, version: 2, changed_by: "example.owner@comfhutt.com", changed_at: "2026-12-26T03:00:00Z", reason: "Invented", ...over });
const project = { project_id: "105", name: "Example Heights", builder: "Example Builder", area: "Bopal", band: "B", display_mode: "scorecard", graded_at: "2026-12-01T00:00:00Z", records_at: "2026-12-01T00:00:00Z", why_not: null, hidden_reason: null, hidden_at: null, missing: [] };
const EVERY = ["overview.read", "controls.read", "controls.write", "money.write", "staff.manage", "projects.read", "projects.write", "notes.use", "history.read", "behaviour.read", "money.read", "chat.read", "health.read", "person.read", "feedback.read", "numbers.export"];

let failed = 0;
const check = (name, ok, more = "") => { if (!ok) failed++; console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : ` ${more}`}`); };

const browser = await chromium.launch();
async function run(size, width, height) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: size === "phone", isMobile: size === "phone" });
  const page = await context.newPage();
  page.setDefaultTimeout(8_000);
  /** `proven`: the server believes who is there. `posts`: every change it was sent. */
  let proven = false, posts = [], high = true, slow = 0, refuse = null;
  await page.route("**/api/**", async (route) => {
    const path = new URL(route.request().url()).pathname.slice(4), json = (body, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (route.request().method() === "POST") {
      posts.push([path, route.request().postDataJSON()]);
      if (!proven) return json(HINT, 403);
      if (slow) await new Promise((r) => setTimeout(r, slow));
      if (refuse) return json({ error: { message: refuse } }, 409);
      if (path === "/controls/chat.effort.high") high = posts.at(-1)[1].value;
      return json({ website_told: true, ok: true });
    }
    if (path === "/me") return json({ email: "example.owner@comfhutt.com", role: "owner", may: EVERY });
    if (path === "/controls") return json({ up_to_date: true, read_at: null, controls: [control({ value: high }), control({ key: "money.daily_usd", label: "AI money a day", kind: "number", unit: "USD", min: 0, max: 15, value: 8, write: "money.write" })] });
    if (path === "/staff") return json({ staff: [{ email: "example.intern@comfhutt.com", role: "intern", active: true, added_by: "example.owner@comfhutt.com", created_at: "2026-12-01T00:00:00Z", last_seen_at: null }], roles: ["owner", "admin", "analyst", "support", "intern"].map((role) => ({ role, may: [] })), permissions: [] });
    if (path === "/projects") return json({ page_size: 50, old_days: 90, counts: { all: 1, hidden: 0, not_graded: 0, old: 0 }, found: 1, projects: [project] });
    if (path === "/notes") return json({ notes: [{ id: 1, kind: "task", text: "Invented task", author: "example.owner@comfhutt.com", created_at: "2026-12-01T00:00:00Z", done_by: null, done_at: null }] });
    return json({ error: { message: "Invented server: nothing here." } }, 500);
  });
  const ours = page.locator("dialog[open]"), theirs = page.locator("#stand-in-proof"), code = theirs.getByLabel("Code");
  /** The browser's own word on what a press in the middle of a thing would reach. */
  const onTop = (locator) => locator.evaluate((el) => { const r = el.getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return hit === el || el.contains(hit); });
  const inTheirs = () => page.evaluate(() => Boolean(document.activeElement?.closest("#stand-in-proof")));
  const shot = (name) => SHOTS && page.screenshot({ path: join(SHOTS, `staff-${name}-${size}.png`) });
  const start = async (open, reason = "Costs too much today") => { posts = []; proven = false; await open(); await ours.waitFor(); await ours.getByLabel("Why").fill(reason); };
  const said = (name, ...rest) => check(`${size}: ${name}`, ...rest);

  await page.goto(`${SITE}/controls`);
  const off = page.getByRole("button", { name: "Switch off: High answers" }), on = page.getByRole("button", { name: "Switch on: High answers" });
  await off.waitFor();

  // With the mouse or a finger.
  await start(() => off.click());
  await shot("1-our-window");
  await ours.getByRole("button", { name: "Switch off" }).click();
  await theirs.waitFor();
  said("their window is on top", await onTop(code));
  said("our window has stepped aside", (await ours.count()) === 0);
  said("their field has the focus", await inTheirs());
  await shot("2-proof-on-top");
  // A press in the usual way: Playwright refuses when something else would get it.
  await theirs.getByRole("button", { name: "Close modal" }).click();
  await ours.waitFor();
  said("after a cancel our window is back and on top", await onTop(ours.getByLabel("Why")));
  said("the reason is kept", (await ours.getByLabel("Why").inputValue()) === "Costs too much today");
  said("it says that nothing was changed", /nothing was changed/.test(await ours.getByRole("alert").innerText()));
  said("one request, no change", posts.length === 1 && high);
  await shot("3-back-after-cancel");

  // With the keyboard: Escape in their window closes theirs and not ours.
  await ours.getByLabel("Why").focus();
  await page.keyboard.press("Tab"); await page.keyboard.press("Tab"); await page.keyboard.press("Enter");
  await theirs.waitFor();
  for (let i = 0; i < 4; i++) await page.keyboard.press("Tab");
  said("Tab stays in their window", await inTheirs());
  await page.keyboard.press("Escape");
  await ours.waitFor(); await page.waitForTimeout(150);
  said("Escape in their window leaves ours open", (await theirs.count()) === 0 && (await ours.count()) === 1);
  await page.keyboard.press("Escape");
  await ours.waitFor({ state: "detached" });
  said("a second Escape closes ours, and the focus is on the button that opened it", await off.evaluate((el) => el === document.activeElement));

  // The proof is given, by keyboard alone.
  await start(() => page.keyboard.press("Enter"));
  await page.keyboard.press("Tab"); await page.keyboard.press("Tab"); await page.keyboard.press("Enter");
  await theirs.waitFor();
  proven = true; slow = 400;
  await page.keyboard.type("424242"); await page.keyboard.press("Enter");
  await theirs.waitFor({ state: "detached" });
  await ours.waitFor();
  said("while the change goes again our window waits, with its buttons off", (await ours.getByRole("button").evaluateAll((all) => all.every((b) => b.disabled))));
  await page.keyboard.press("Escape"); await page.keyboard.press("Escape");
  await on.waitFor(); await page.waitForTimeout(100);
  said("after the proof the change is made and both windows are gone", !high && (await page.locator("dialog, #stand-in-proof").count()) === 0);
  said("sent twice and no more: the ask and the change", posts.length === 2, JSON.stringify(posts));
  said("the focus is on the switch again", await on.evaluate((el) => el === document.activeElement));
  await shot("4-changed");
  slow = 0;

  // Two quick presses are one change.
  await start(() => on.click(), "Back to normal"); proven = true;
  await ours.locator("form").evaluate((form) => { form.requestSubmit(); form.requestSubmit(); });
  await off.waitFor();
  said("two quick presses are one change", posts.length === 1, JSON.stringify(posts));

  // A refusal after the proof comes back into our window, with the typed number.
  await start(() => page.getByRole("button", { name: "Change: AI money a day", exact: true }).click(), "A smaller amount");
  await ours.getByLabel(/US dollars/).fill("5.5");
  await ours.getByRole("button", { name: "Save" }).click();
  await theirs.waitFor(); await theirs.getByRole("button", { name: "Close modal" }).click(); await ours.waitFor();
  said("a typed number is kept after a cancel", (await ours.getByLabel(/US dollars/).inputValue()) === "5.5");
  await ours.getByRole("button", { name: "Save" }).click();
  await theirs.waitFor(); proven = true; refuse = "Someone else changed it first.";
  await code.fill("1"); await theirs.getByRole("button", { name: "Continue" }).click();
  await ours.getByText("Someone else changed it first.").waitFor();
  said("a refusal after the proof is said in our window", (await ours.getByLabel(/US dollars/).inputValue()) === "5.5");
  refuse = null;
  await ours.getByRole("button", { name: "Cancel" }).click();

  // Their window never comes: there is a way back.
  await start(() => off.click());
  await page.evaluate(() => { const add = document.body.append; document.body.append = (el) => { if (el.id !== "stand-in-proof") add.call(document.body, el); }; });
  await ours.getByRole("button", { name: "Switch off" }).click();
  await page.getByRole("button", { name: "Go back" }).click();
  await ours.waitFor();
  said("without their window there is a way back, and nothing is changed", (await ours.getByLabel("Why").inputValue()) === "Costs too much today" && high && posts.length === 1);

  // Undo has no window of ours.
  await page.reload(); await off.waitFor(); posts = []; proven = false;
  await page.getByRole("button", { name: "Undo the last change: High answers" }).click();
  await theirs.waitFor();
  said("Undo: their window is on top", await onTop(code));
  await theirs.getByRole("button", { name: "Close modal" }).click();
  await page.getByText(/High answers: You did not confirm/).waitFor();
  said("Undo: a cancel says that nothing was changed", posts.length === 1);

  // The other places with a window of ours, and the notes.
  await page.goto(`${SITE}/people`);
  await start(() => page.getByRole("button", { name: "Add a person" }).click(), "Joins the team");
  await ours.getByLabel("Work address").fill("example.new");
  await ours.getByLabel("Role").selectOption("support");
  await ours.getByRole("button", { name: "Add", exact: true }).click();
  await theirs.waitFor();
  said("People: their window is on top", await onTop(code));
  await page.keyboard.press("Escape"); await ours.waitFor();
  said("People: name, role and reason are kept", (await ours.getByLabel("Work address").inputValue()) === "example.new" && (await ours.getByLabel("Role").inputValue()) === "support" && (await ours.getByLabel("Why").inputValue()) === "Joins the team");
  await ours.getByRole("button", { name: "Add", exact: true }).click(); await theirs.waitFor(); proven = true;
  await code.fill("1"); await page.keyboard.press("Enter"); await ours.waitFor({ state: "detached" }); await theirs.waitFor({ state: "detached" });
  await page.waitForFunction(() => !document.querySelector("dialog"));
  said("People: added once", posts.length === 3 && posts[2][1].role === "support", JSON.stringify(posts));

  await page.goto(`${SITE}/projects`);
  await start(async () => { await page.getByRole("button", { name: /^Actions for/ }).first().click(); await page.getByRole("button", { name: /^Hide/ }).first().click(); }, "The builder disputes it");
  await ours.getByRole("button", { name: "Hide", exact: true }).click(); await theirs.waitFor();
  said("Projects: their window is on top", await onTop(code));
  proven = true; await code.fill("1"); await page.keyboard.press("Enter"); await theirs.waitFor({ state: "detached" });
  await page.waitForFunction(() => !document.querySelector("dialog"));
  said("Projects: hidden once", posts.length === 2);

  await page.goto(`${SITE}/notes`); posts = []; proven = false;
  await page.getByLabel(/^Text/).fill("An invented note"); await page.getByRole("button", { name: "Add" }).click(); await theirs.waitFor();
  said("Notes: their window is on top", await onTop(code));
  await theirs.getByRole("button", { name: "Close modal" }).click(); await page.getByText(/nothing was changed/).waitFor();
  said("Notes: the text is kept", (await page.getByLabel(/^Text/).inputValue()) === "An invented note");
  await context.close();
}
try { await Promise.all([run("desktop", 1280, 800), run("phone", 360, 740)]); } catch (error) { failed++; console.log(`FAIL stopped: ${error.message.split("\n").slice(0, 6).join(" | ")}`); }
await browser.close();
console.log(failed ? `${failed} failed` : "all passed");
process.exit(failed ? 1 : 0);
