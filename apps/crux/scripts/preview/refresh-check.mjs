// Checks, on a built site, that a new grade and a hidden project reach every page at once.
//   SITE=http://localhost:4633 PURGE_SECRET=... RECORDS=<a COPY of the stored grades> node scripts/preview/refresh-check.mjs
// The site must be built against a stand-in gateway (AGENT=stub) that reads the same RECORDS folder. The folder is written to.
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const { SITE = "http://localhost:4633", PURGE_SECRET = "", RECORDS } = process.env;
if (!RECORDS || /buyer-agent\/data\/?$/.test(RECORDS)) throw new Error("RECORDS must be a copy of the stored grades, not the folder itself.");
const ID = process.env.ID ?? "19180";
const file = join(RECORDS, `${ID}.json`), hidden = join(RECORDS, `${ID}.hidden`);
const original = readFileSync(file, "utf8");
const page = async (path) => (await fetch(SITE + path)).text();
const purge = async (body) => {
  const answer = await fetch(`${SITE}/api/purge`, { method: "POST", headers: { "x-purge-secret": PURGE_SECRET }, body: JSON.stringify(body) });
  if (!answer.ok) throw new Error(`refresh refused: ${answer.status}`);
};
let failed = 0;
const check = (name, good) => { if (!good) failed += 1; console.log(good ? "PASS" : "FAIL", name); };

/** Store the record again with a mark in its strongest starting point and another date. */
function regrade(mark, gradedAt) {
  const item = JSON.parse(original), payload = item.payload ?? item;
  payload.graded_at = gradedAt;
  payload.starting_points[0].saw = `${mark}. ${payload.starting_points[0].saw}`;
  writeFileSync(file, JSON.stringify(item));
}
const both = async (mark) => (await Promise.all(["/ask", `/p/${ID}`].map(page))).map((html) => html.includes(mark));

try {
  rmSync(hidden, { force: true });
  await purge({ all: true });
  const name = JSON.parse(original).payload?.project.name ?? JSON.parse(original).project.name;
  check("both pages name the project to begin with", (await both(name)).every(Boolean));

  regrade("FIRSTMARK", "2031-02-03T00:00:00.000Z");
  check("before a refresh the stored pages are unchanged", (await both("FIRSTMARK")).every((seen) => !seen));
  await purge({ paths: [`/p/${ID}`] });
  check("one project's refresh changes /ask and its own page at once", (await both("FIRSTMARK")).every(Boolean));
  check("the page has the new date", (await page(`/p/${ID}`)).includes("2031-02-03"));

  regrade("SECONDMARK", "2031-02-04T00:00:00.000Z");
  await purge({ all: true });
  check("a refresh of everything changes both at once", (await both("SECONDMARK")).every(Boolean));

  writeFileSync(hidden, "");
  await purge({ paths: [`/p/${ID}`] });
  const [home, own] = await Promise.all(["/ask", `/p/${ID}`].map(page));
  check("a hidden project leaves /ask at once, name and starting point", !home.includes("SECONDMARK") && !home.includes(name));
  check("a hidden project's own page shows nothing from its record", !own.includes("SECONDMARK") && !own.includes("2031-02-04"));
} finally {
  writeFileSync(file, original);
  rmSync(hidden, { force: true });
  await purge({ all: true });
}
console.log(failed ? `${failed} failed` : "all passed");
process.exit(failed ? 1 : 0);
