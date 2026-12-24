// Checks on a BUILT site that the backend's page refresh reaches /ask and /p/<id>, in English and in Gujarati.
//   SITE=http://localhost:4633 PURGE_SECRET=... RECORDS=<a COPY of the stored grades> WORDS=<a COPY of their Gujarati sentences>
//   node scripts/preview/refresh-check.mjs
// The site must read its grades from a gateway started with AGENT=stub, PREVIEW_DATA=$RECORDS and PREVIEW_WORDS=$WORDS.
// It changes one record in those copies, and puts it back.
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const { SITE = "http://localhost:4633", PURGE_SECRET = "", RECORDS, WORDS } = process.env;
if (!RECORDS || !WORDS || [RECORDS, WORDS].some((folder) => /buyer-agent\//.test(folder))) throw new Error("Set RECORDS and WORDS to copies, never to the originals.");
const ID = process.env.ID ?? "19180";
const file = join(RECORDS, `${ID}.json`), words = join(WORDS, `${ID}.gu.json`), hidden = join(RECORDS, `${ID}.hidden`);
const original = readFileSync(file, "utf8"), originalWords = readFileSync(words, "utf8");
const stored = JSON.parse(original).payload ?? JSON.parse(original);
const PAGES = ["/ask", `/p/${ID}`];
/** The two languages are two separate stored pages behind one address. */
const page = async (path, lang) => (await fetch(SITE + path, { headers: { cookie: `crux-lang=${lang}` } })).text();
const purge = async (body) => {
  const answer = await fetch(`${SITE}/api/purge`, { method: "POST", headers: { "x-purge-secret": PURGE_SECRET }, body: JSON.stringify(body) });
  if (!answer.ok) throw new Error(`purge answered ${answer.status}`);
};
let failed = 0;
const check = (name, good) => { if (!good) failed += 1; console.log(good ? "PASS" : "FAIL", name); };

const english = (mark) => `${mark}. ${stored.starting_points[0].saw}`;
const gujarati = (mark) => `${mark} નવું લખાણ`;
/** Store the record again with a mark in its strongest starting point and another date, and the same in Gujarati. */
function regrade(mark, gradedAt, translated = true) {
  const item = JSON.parse(original), payload = item.payload ?? item;
  payload.graded_at = gradedAt;
  payload.starting_points[0].saw = english(mark);
  writeFileSync(file, JSON.stringify(item));
  const page = JSON.parse(originalWords);
  if (translated) writeFileSync(words, JSON.stringify({ ...page, graded_at: gradedAt, texts: { ...page.texts, [english(mark)]: gujarati(mark) } }));
}
/** On screen, not only in the data sent along with the page. */
const visible = (html) => html.replace(/<script[\s\S]*?<\/script>/g, "");
const shows = async (lang, text) => (await Promise.all(PAGES.map((path) => page(path, lang)))).map((html) => visible(html).includes(text));

try {
  rmSync(hidden, { force: true });
  await purge({ all: true });
  for (const lang of ["en", "gu"]) check(`${lang}: both pages name the project to begin with`, (await shows(lang, stored.project.name)).every(Boolean));

  regrade("FIRSTMARK", "2031-02-03T00:00:00.000Z");
  for (const lang of ["en", "gu"]) check(`${lang}: before a refresh the stored pages are unchanged`, (await shows(lang, "FIRSTMARK")).every((seen) => !seen));
  await purge({ paths: [`/p/${ID}`] });
  check("en: one project's refresh changes /ask and its own page at once", (await shows("en", "FIRSTMARK.")).every(Boolean));
  check("gu: one project's refresh changes both at once, in Gujarati", (await shows("gu", gujarati("FIRSTMARK"))).every(Boolean));
  for (const lang of ["en", "gu"]) check(`${lang}: the page has the new date`, (await page(`/p/${ID}`, lang)).includes("2031-02-03"));

  regrade("SECONDMARK", "2031-02-04T00:00:00.000Z", false);
  await purge({ all: true });
  check("en: a refresh of everything changes both at once", (await shows("en", "SECONDMARK.")).every(Boolean));
  check("gu: a new sentence without a translation is shown in English, and never the old one", (await shows("gu", "SECONDMARK.")).every(Boolean) && (await shows("gu", "FIRSTMARK")).every((seen) => !seen));

  writeFileSync(hidden, "");
  await purge({ paths: [`/p/${ID}`] });
  for (const lang of ["en", "gu"]) {
    const [home, own] = await Promise.all(PAGES.map((path) => page(path, lang)));
    check(`${lang}: a hidden project leaves /ask at once, name and starting point`, !home.includes("MARK") && !home.includes(stored.project.name));
    check(`${lang}: a hidden project's own page shows nothing from its record`, !own.includes("MARK") && !own.includes("2031-02-04"));
  }
} finally {
  writeFileSync(file, original);
  writeFileSync(words, originalWords);
  rmSync(hidden, { force: true });
  await purge({ all: true });
}
console.log(failed ? `${failed} failed` : "all passed");
process.exit(failed ? 1 : 0);
