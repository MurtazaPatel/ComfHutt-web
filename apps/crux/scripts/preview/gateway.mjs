// Local preview only. One address for everything the pages call:
//   /api/cgm21/public/*  the chat and grade server (AGENT_URL). If it is down, stored grades come from PREVIEW_DATA.
//   /api/crux/live       what staff switched, from the same server. If it is down, there is no answer, as on a site without it.
//   /api/crux/*          invented data for the signed-in pages.
// AGENT=stub answers questions without the chat server, for testing.
// ACCOUNT_URL=<the same server, started by the backend's scripts/buyer-agent/joined.ts> keeps chats, about-me and saved
// lists on that real server instead of in memory, and signs each question in with one of its test tokens.
import http from "node:http";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { invented } from "./invented.mjs";
import { createAbout } from "./about.mjs";
import { createChats } from "./chats.mjs";
import { createKept } from "./kept.mjs";
import { stubAnswer } from "./stub-agent.mjs";

const PORT = Number(process.env.GATEWAY_PORT || 4602);
const SITE = process.env.PREVIEW_SITE || "http://crux.localhost:4601";
const AGENT_URL = new URL(process.env.AGENT_URL || "http://127.0.0.1:4597");
const ACCOUNT_URL = process.env.ACCOUNT_URL ? new URL(process.env.ACCOUNT_URL) : null;
const DATA = process.env.PREVIEW_DATA;
const WORDS = process.env.PREVIEW_WORDS;
const PUBLIC = "/api/cgm21/public";
const ORIGIN = /^http:\/\/(?:crux\.localhost|localhost|127\.0\.0\.1)(?::\d+)?$/;

/** As the live site does while the Scorecard switch is off: no letter, "not graded yet". */
const asLive = (payload) => (payload.display_mode !== "scorecard" ? payload : {
  ...payload, public_status: "not_graded_yet", display_mode: "not_graded", grade_letter: null,
  not_graded_reason: payload.not_graded_reason ?? "Not enough checked records yet for a letter grade.",
});

/** An empty file named <id>.hidden hides a project, as the live server does while its records are reviewed. */
const isHidden = (id) => Boolean(DATA) && existsSync(join(DATA, `${id}.hidden`));

/** Read again each time, so replaced files show without a restart. */
function readPayloads() {
  if (!DATA) return [];
  return readdirSync(DATA).filter((name) => /^\d+\.json$/.test(name) && !isHidden(name.slice(0, -5))).flatMap((name) => {
    try {
      const item = JSON.parse(readFileSync(join(DATA, name), "utf8"));
      return [asLive(item.payload ?? item)];
    } catch {
      return []; // Being replaced at this moment.
    }
  });
}

/** The record's sentences in Gujarati, until the chat server has that address itself. Same rules as the grade: hidden is hidden. */
function storedWords(id, lang) {
  if (lang !== "gu") return [400, { error: { code: "bad_request", message: "Unknown language." } }];
  try {
    if (WORDS && !isHidden(id)) return [200, JSON.parse(readFileSync(join(WORDS, `${id}.gu.json`), "utf8"))];
  } catch {
    // None made for this project.
  }
  return [404, { error: { code: "not_found", message: "This project is not in our records yet." } }];
}

/** Saved projects and checklists of the invented accounts, until the preview stops. */
const kept = createKept((id) => {
  const project = readPayloads().find((payload) => payload.project.project_id === id)?.project;
  return project ? { name: project.name, builder: project.promoter_name, area: project.area ?? project.district } : null;
});

/** Chats of the invented accounts, with two older ones to open for the demo account. */
const chats = createChats((id) => {
  const payload = readPayloads().find(({ project }) => project.project_id === id);
  return payload ? { name: payload.project.name, gradeId: payload.methodology.grade_id, gradedAt: payload.graded_at } : null;
});

/** What CRUX knows about the invented accounts. A new one starts with nothing, the demo one with two notes. */
const about = createAbout((token) => (token.startsWith("preview_new") ? [] : [
  { type: "must_have", text: "TEST Wants covered parking for two cars", at: new Date(Date.now() - 86_400_000).toISOString() },
  { type: "timing", text: "TEST Children change school in June", at: new Date(Date.now() - 3 * 86_400_000).toISOString() },
  { type: "home_wish", wish: "pooja_room", text: "wants a pooja or prayer room", at: new Date(Date.now() - 4 * 86_400_000).toISOString() },
  { type: "told_by_builder", text: "TEST Possession in 6 months", at: new Date(Date.now() - 5 * 86_400_000).toISOString() },
]));

function stored(path) {
  const payloads = readPayloads();
  if (path === "/index") {
    const rows = payloads.map(({ project, ...payload }) => ({
      id: project.project_id, n: project.name, b: project.promoter_name, a: project.area, d: project.district,
      s: project.gujrera_status, g: payload.grade_letter, m: payload.display_mode, t: payload.showcase_tags, w: 1, ga: payload.graded_at, ra: payload.records_checked_at,
    }));
    return [200, { generated_at: new Date().toISOString(), scorecard_live: false, records_checked_at_max: null, count: rows.length, rows }];
  }
  if (path === "/waitlist/cities") return [200, []];
  const asked = /^\/grade\/(\d+)$/.exec(path)?.[1];
  if (asked && isHidden(asked)) return [404, { status: "not_graded_yet", reason_code: "temporarily_unavailable", error: { code: "not_graded", message: "Temporarily unavailable." } }];
  const payload = payloads.find((item) => path === `/grade/${item.project.project_id}`);
  if (payload?.display_mode === "not_graded") return [404, { status: "not_graded_yet", display_mode: "not_graded", reason_code: "not_enough_records", error: { code: "not_graded", message: "Not graded yet." }, payload }];
  if (payload) return [200, { status: "graded", display_mode: payload.display_mode, payload }];
  return [404, { error: { code: "not_found", message: "This project is not in our records yet." } }];
}

/** Something to come back to: one chat from yesterday and one from last month, once for each invented account. */
const seeded = new Set();
function addOldChats(token) {
  if (seeded.has(token)) return;
  seeded.add(token);
  const [payload] = readPayloads();
  if (!payload) return;
  const { project_id: id } = payload.project;
  const line = payload.checks.find(({ state }) => state === "scored");
  const ago = (days) => new Date(Date.now() - days * 86_400_000).toISOString();
  const say = (question, days) => ({ mode: "ask", at: ago(days), question, projects: [id], lines: [{ kind: "record", label: line.name, text: `TEST. ${line.headline}`, project_id: id, sources: [{ name: "GujRERA public records", dated: "2026-11-04", url: null }] }] });
  const one = `00000000-0000-4000-8000-${"1".padStart(12, "0")}`, two = `00000000-0000-4000-8000-${"2".padStart(12, "0")}`;
  chats.keep({ token, chat: one, turn: { mode: "ready", at: ago(1), question: "", ready: { key: "open", project_id: id, grade_id: null }, projects: [id] } });
  chats.keep({ token, chat: one, turn: say("TEST. Is the building work on time?", 1) });
  chats.keep({ token, chat: one, turn: { mode: "ready", at: ago(1), question: "", ready: { key: "ask_builder", project_id: id, grade_id: null }, projects: [id] } });
  chats.keep({ token, chat: two, turn: say("TEST. What do I ask before I pay the booking amount?", 30) });
}

/** The preview's token is an invented name. The real server wants a test token of its own, which lasts an hour. */
const tokens = new Map();
async function realBearer(authorization) {
  const user = authorization?.replace(/^Bearer /, "").replace(/\W/g, "").slice(0, 64);
  if (!user) return null;
  const known = tokens.get(user);
  if (known && known.until > Date.now()) return known.bearer;
  const answer = await fetch(new URL(`/dev/token?user=${user}`, ACCOUNT_URL));
  const { token } = await answer.json();
  if (!token) throw new Error("No test token.");
  const bearer = `Bearer ${token}`;
  tokens.set(user, { bearer, until: Date.now() + 50 * 60_000 });
  return bearer;
}

const readBody = (request) => new Promise((resolve) => {
  const parts = [];
  let size = 0;
  request.on("data", (part) => { size += part.length; if (size < 100_000) parts.push(part); });
  request.on("end", () => resolve(Buffer.concat(parts)));
});

http.createServer(async (request, response) => {
  const { origin } = request.headers;
  const headers = {
    "content-type": "application/json",
    ...(ORIGIN.test(origin ?? "") ? { "access-control-allow-origin": origin, "access-control-allow-credentials": "true", vary: "Origin" } : {}),
    "access-control-allow-headers": "authorization, content-type, accept",
    "access-control-allow-methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
    "access-control-expose-headers": "Retry-After",
  };
  const json = (status, body) => response.writeHead(status, headers).end(JSON.stringify(body));
  if (request.method === "OPTIONS") return void response.writeHead(204, headers).end();
  const url = new URL(request.url, "http://preview.invalid");
  const raw = await readBody(request);
  const parsed = () => { try { return JSON.parse(raw.toString("utf8")); } catch { return null; } };

  if (url.pathname.startsWith("/api/crux/")) {
    const path = url.pathname.slice("/api/crux".length);
    const token = request.headers.authorization?.replace(/^Bearer /, "") || null;
    if (path === "/live") {
      try {
        const answer = await fetch(new URL(url.pathname, AGENT_URL));
        return json(answer.status, await answer.json());
      } catch {
        return json(503, { error: { code: "PREVIEW", message: "The chat server is not running." } });
      }
    }
    if (ACCOUNT_URL && /^\/(chats|about-me|kept)(\/|$)/.test(path)) {
      try {
        const bearer = await realBearer(request.headers.authorization);
        const answer = await fetch(new URL(url.pathname + url.search, ACCOUNT_URL), {
          method: request.method,
          headers: { "content-type": "application/json", ...(bearer ? { authorization: bearer } : {}) },
          body: raw.length ? raw : undefined,
        });
        const body = Buffer.from(await answer.arrayBuffer());
        const after = answer.headers.get("retry-after");
        return void response.writeHead(answer.status, { ...headers, ...(after ? { "retry-after": after } : {}) }).end(body);
      } catch {
        return json(503, { success: false, error: { code: "PREVIEW", message: "The account server is not running.", status: 503 } });
      }
    }
    if (/^\/kept(\/|$)/.test(path)) {
      // For looking at the other states: KEPT=missing answers as a server without the tables.
      if (process.env.KEPT === "missing") return json(503, { success: false, error: { code: "KEPT_UNAVAILABLE", message: "TEST", status: 503 } });
      const answer = kept({ method: request.method, path: path.slice("/kept".length).replace(/\/$/, ""), query: url.searchParams, token, body: parsed() });
      return json(answer.status, answer.body);
    }
    if (/^\/about-me(\/|$)/.test(path)) {
      // ABOUT=missing answers as a server that does not have it yet.
      if (process.env.ABOUT === "missing") return json(503, { error: { code: "ABOUT_UNAVAILABLE", message: "TEST" } });
      const answer = about({ method: request.method, path: path.slice("/about-me".length).replace(/\/$/, ""), token, body: parsed() });
      return json(answer.status, answer.body);
    }
    if (/^\/chats(\/|$)/.test(path)) {
      // CHATS=missing answers as a server without the tables, as does KEPT=missing for the lists above.
      if (process.env.CHATS === "missing") return json(503, { success: false, error: { code: "CHATS_UNAVAILABLE", message: "TEST", status: 503 } });
      if (token) addOldChats(token);
      const answer = chats({ method: request.method, path: path.slice("/chats".length).replace(/\/$/, ""), query: url.searchParams, token, body: parsed() });
      return json(answer.status, answer.body);
    }
    const result = invented({ method: request.method, path, token, body: parsed(), origin: SITE });
    if (!result) return json(404, { success: false, error: { code: "PREVIEW", message: "Not part of the preview." } });
    if (!result.stream) return json(result.status, result.body);
    response.writeHead(200, { ...headers, "content-type": "text/event-stream" });
    for (const message of result.stream) {
      response.write(`data: ${JSON.stringify({ type: "progress", data: { message } })}\n\n`);
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    return void response.end(`data: ${JSON.stringify({ type: "done", data: result.done })}\n\n`);
  }

  if (!url.pathname.startsWith(PUBLIC)) return json(404, { error: { code: "not_found", message: "Not part of the preview." } });
  const path = url.pathname.slice(PUBLIC.length);
  if (path === "/ask" && process.env.AGENT === "stub") return void stubAnswer({
    body: parsed(), payloads: readPayloads(), response, headers,
    keep: (turn) => chats.after({ ...turn, token: request.headers.authorization?.replace(/^Bearer /, "") || null }),
  });
  // Emails, feedback and page events typed into a preview are accepted and thrown away.
  if (request.method === "POST" && path !== "/ask" && (path !== "/ask/usage" || process.env.AGENT === "stub")) return json(200, path === "/events" ? { ok: true, accepted: 0, dropped: 0 } : { ok: true });

  const words = /^\/ask\/words\/(\d+)$/.exec(path)?.[1];
  const own = () => (words ? storedWords(words, url.searchParams.get("lang")) : stored(path));
  if (process.env.AGENT === "stub") return json(...own());

  let bearer = null;
  if (ACCOUNT_URL && (path === "/ask" || path === "/ask/usage")) {
    // Without a token the question is still asked, only nothing is saved.
    bearer = await realBearer(request.headers.authorization).catch(() => null);
  }
  const upstream = http.request(new URL(url.pathname + url.search, AGENT_URL), {
    method: request.method,
    headers: { accept: request.headers.accept ?? "*/*", "content-type": "application/json", "content-length": raw.length, ...(bearer ? { authorization: bearer } : {}) },
  }, (answer) => {
    if (words && answer.statusCode === 404) { answer.resume(); return void json(...own()); }
    const keep = Object.fromEntries(["content-type", "retry-after", "cache-control"].flatMap((name) => (answer.headers[name] ? [[name, answer.headers[name]]] : [])));
    response.writeHead(answer.statusCode, { ...headers, ...keep });
    answer.on("error", () => response.destroy());
    answer.pipe(response);
  });
  upstream.on("error", () => {
    if (response.headersSent) return void response.destroy();
    if (path.startsWith("/ask") && !words) return json(503, { error: { code: "unavailable", message: "The chat server is not running." } });
    json(...own());
  });
  response.on("close", () => upstream.destroy()); // Stop in the browser also stops the answer.
  upstream.end(raw);
}).listen(PORT, "127.0.0.1", () => console.log(`preview gateway on ${PORT}, ${readPayloads().length} stored projects, answers from ${process.env.AGENT === "stub" ? "the stub" : AGENT_URL.origin}`));
