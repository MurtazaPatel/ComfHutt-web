// Writes stored grades for the local preview of the hero ideas. The names are real; every grade and fact is INVENTED, and so are the areas of Gharana, Scarlet Springs and Celestial Living.
// Usage: node scripts/preview/six-projects.mjs <folder> [how many, 6 unless set]   then PREVIEW_DATA=<folder> AGENT=stub scripts/preview/start.sh
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [folder, count = "6"] = process.argv.slice(2);
if (!folder) throw new Error("Say which folder to write to.");
const NAMES = [["13413", "Gharana", "Daskroi"], ["17012", "Paradise Exotica", "Ahmedabad City"], ["19180", "The Grand Serenity", "Ahmedabad City"], ["19681", "Pushkar Laxmi Sky", "Ahmedabad City"], ["900005", "Scarlet Springs", "Sanand"], ["900006", "Celestial Living", "Ahmedabad City"]];
// Later there will be dozens: these show the width of a long name and a missing area.
for (let i = 7; i <= Number(count); i++) NAMES.push([String(900000 + i), i % 5 ? `Test Project ${i}` : `Test Project ${i} With A Much Longer Registered Name Phase 2`, i % 4 ? "Daskroi" : null]);

const { payloads } = JSON.parse(readFileSync(new URL("../../src/lib/fg1/fixtures/grade-payload-v1.sample.json", import.meta.url), "utf8"));
mkdirSync(folder, { recursive: true });
for (const [id, name, area] of NAMES.slice(0, Number(count))) {
  const base = structuredClone(payloads[0]);
  writeFileSync(join(folder, `${id}.json`), JSON.stringify({
    ...base,
    project: { ...base.project, project_id: id, gujrera_entity_id: Number(id), rera_registration: `TEST-${id}`, name, area, project_type: "Residential", lat: null, lng: null },
    public_status: "graded", not_graded_reason: null, display_mode: "lettered", grade_letter: "B",
    overall: { ...base.overall, band: "B", output_level: "full", summary: "TEST. Invented for the preview." },
  }));
}
