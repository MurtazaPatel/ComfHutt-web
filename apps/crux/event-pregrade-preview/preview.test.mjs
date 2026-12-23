import { strict as assert } from "node:assert";
import { test } from "node:test";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { EVENT_PATH, CHECK_NAMES, isEventWindow, parseEventRows } from "./model.mjs";
import { renderEventPreview } from "./render.mjs";
import { handleEventRequest, LOCAL_PORT } from "./server.mjs";

const nowMs = Date.parse("2026-12-10T12:00:00+05:30");
const request = () => ({ method: "GET", url: EVENT_PATH, headers: { host: `127.0.0.1:${LOCAL_PORT}` },
  socket: { remoteAddress: "127.0.0.1" } });

// Synthetic data exists only in this test process; never load it into a demo.
function fixture() {
  return {
    mode: "event_pregrade", policy: "crux_event_pregrade_dec10_v1", status: "assessed",
    event_date_ist: "2026-12-10", valid_from: "2026-12-10T00:00:00+05:30", valid_until: "2026-12-11T00:00:00+05:30",
    publishable_as_official: false, counted_toward_1500: false,
    project: { entity_id: "77777", registration: "PR/GJ/AHMEDABAD/SYNTHETIC.TEST/77777", name: "SYNTHETIC TEST ONLY" },
    event_score: 66.2, event_band: "B",
    checks: Object.keys(CHECK_NAMES).map((code) => ({ code, label: CHECK_NAMES[code],
      status: code === "Z" ? "not_assessed" : "scored", score: code === "Z" ? null : 66.2 })),
    legal_scope: "Test: published Tribunal records only.", methodology_note: "Test note.",
    methodology_hash: "a".repeat(64), evidence_pack_hash: "b".repeat(64), reasons: [],
  };
}

test("the standalone process is disabled by default, before it can bind a socket", () => {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL("./server.mjs", import.meta.url))], {
    encoding: "utf8", env: { ...process.env, CRUX_EVENT_PRE_GRADE_LOCAL: "0" },
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /disabled or outside/);
  assert.equal(result.stdout, "");
});

test("IST time window is exact, including expiry instant", () => {
  assert.equal(isEventWindow(Date.parse("2026-12-09T18:29:59.999Z")), false);
  assert.equal(isEventWindow(Date.parse("2026-12-09T18:30:00.000Z")), true);
  assert.equal(isEventWindow(Date.parse("2026-12-10T18:29:59.999Z")), true);
  assert.equal(isEventWindow(Date.parse("2026-12-10T18:30:00.000Z")), false);
});

test("nonlocal, forwarded, wrong Host, disabled or expired requests never read the event handoff", () => {
  const readInput = () => { throw new Error("private handoff must not be read"); };
  const args = { enabled: true, nowMs, readInput };
  const cases = [
    [request(), { ...args, enabled: false }],
    [request(), { ...args, nowMs: Date.parse("2026-12-11T00:00:00+05:30") }],
    [{ ...request(), socket: { remoteAddress: "192.168.0.2" } }, args],
    [{ ...request(), headers: { host: "public.example" } }, args],
    [{ ...request(), headers: { ...request().headers, "x-forwarded-for": "10.7.0.2" } }, args],
    [{ ...request(), url: "/p/24" }, args],
    [{ ...request(), url: "/event-pregrade?project_id=24" }, args],
    [{ ...request(), method: "POST" }, args],
  ];
  let calls = 0;
  for (const [req, auth] of cases) {
    const response = handleEventRequest(req, { ...auth, readInput: () => { calls++; return readInput(); } });
    assert.equal(response.status, 404);
    assert.equal(response.body, "Not found");
    assert.match(response.headers["X-Robots-Tag"], /noindex/);
  }
  assert.equal(calls, 0);
});

test("approved loopback request with no file shows a responsive, unindexed empty state", () => {
  const response = handleEventRequest(request(), { enabled: true, nowMs });
  assert.equal(response.status, 200);
  assert.equal(response.headers["Cache-Control"], "no-store");
  assert.match(response.headers["Content-Security-Policy"], /default-src 'none'/);
  assert.match(response.body, /Event Pre-grade · 6 of 7 checks · Land not assessed/);
  assert.match(response.body, /This is not an official CRUX Grade, and the result may change after the Land review\./);
  assert.match(response.body, /10 December 2026 · IST/);
  assert.match(response.body, /No projects, letters or scores are shown/);
  assert.match(response.body, /<meta name="robots" content="noindex/);
  assert.match(response.body, /@media\(max-width:720px\)/);
  assert.doesNotMatch(response.body, /data-event-letter|SYNTHETIC|og:image/);
});

test("strict preview parsing refuses mislabeled grades, scored Land and missing sixth check", () => {
  for (const change of [
    (v) => { v.publishable_as_official = true; },
    (v) => { v.counted_toward_1500 = true; },
    (v) => { v.valid_until = "2026-12-12T00:00:00+05:30"; },
    (v) => { v.methodology_hash = "x"; },
    (v) => { v.checks[6].status = "scored"; v.checks[6].score = 50; },
    (v) => { v.checks[3].status = "not_assessed"; v.checks[3].score = null; },
    (v) => { v.status = "unavailable"; },
    (v) => { v.project.name = ""; },
    (v) => { v.event_score = Infinity; },
    (v) => { v.event_band = "A++"; },
    (v) => { v.project.registration = "PR/GJ/OTHER/SYNTHETIC"; },
  ]) {
    const v = fixture();
    change(v);
    assert.throws(() => parseEventRows(v));
    assert.doesNotMatch(renderEventPreview(v), /data-event-letter|SYNTHETIC/);
  }
  assert.throws(() => parseEventRows([fixture(), fixture()]), /duplicate/);
});

test("an event letter is labeled as nonofficial; names and note text cannot inject HTML", () => {
  const v = fixture();
  v.project.name = "<img src=x> SYNTHETIC";
  v.legal_scope = "<script>fake()</script>";
  const html = renderEventPreview(v);
  assert.match(html, /Event Pre-grade letter/);
  assert.match(html, /Not an official CRUX Grade/);
  assert.match(html, /data-event-letter>B</);
  assert.match(html, /&lt;img src=x&gt;/);
  assert.match(html, /&lt;script&gt;fake\(\)&lt;\/script&gt;/);
  assert.doesNotMatch(html, /<script>|<img src=x>/);
  assert.match(html, /Land potential<\/span><span>Not assessed/);
});

test("the full approved notice sits next to each event letter even when the engine repeats it", () => {
  const v = fixture();
  const approved = "Based on 6 of 7 checks. Land was not assessed because we couldn’t verify enough current evidence. Land is excluded from this result. This is not an official CRUX Grade, and the result may change after the Land review.";
  v.methodology_note = approved;
  const html = renderEventPreview(v);
  const group = html.match(/<section class="result-group".*?<\/section>/s)?.[0];
  assert.ok(group);
  assert.match(group, /aria-describedby="event-disclaimer-77777"/);
  assert.match(group, /id="event-disclaimer-77777" data-event-disclaimer>/);
  assert.ok(group.includes(approved));
  assert.ok(group.indexOf('data-event-letter>B') < group.indexOf(approved));
  assert.equal(html.split(approved).length - 1, 1);
});

test("an honest named unavailable result never shows a letter or internal reason text", () => {
  const v = fixture();
  v.status = "unavailable";
  v.event_band = v.event_score = null;
  v.evidence_pack_hash = null;
  v.reasons = ["/private/file/secret.json"];
  const html = renderEventPreview(v);
  assert.match(html, /SYNTHETIC TEST ONLY/);
  assert.match(html, /No event letter or score is available/);
  assert.doesNotMatch(html, /data-event-letter|secret\.json|66\.2/);
});
