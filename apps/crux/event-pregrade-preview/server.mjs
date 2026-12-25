import { constants, closeSync, fstatSync, openSync, readSync } from "node:fs";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { EVENT_END_MS, EVENT_PATH, isEventWindow } from "./model.mjs";
import { renderEventPreview } from "./render.mjs";

export const LOCAL_PORT = 4310;
const LIMIT = 128 * 1024;
const HEADERS = {
  "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow, noarchive, nosnippet",
  "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY",
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src data:; form-action 'none'; base-uri 'none'; frame-ancestors 'none'",
};

export function readLocalEventFile(path) {
  if (!path) return null;
  let fd;
  try {
    fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    const first = fstatSync(fd);
    if (!first.isFile() || first.size > LIMIT) return null;
    const bytes = Buffer.alloc(LIMIT + 1);
    let n = 0;
    while (n < bytes.length) {
      const read = readSync(fd, bytes, n, bytes.length - n, null);
      if (read === 0) break;
      n += read;
    }
    const last = fstatSync(fd);
    if (n > LIMIT || n !== first.size || last.size !== first.size ||
        last.mtimeMs !== first.mtimeMs || last.ctimeMs !== first.ctimeMs) return null;
    return JSON.parse(bytes.toString("utf8", 0, n));
  } catch {
    return null;
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}

export function handleEventRequest(req, { enabled, nowMs, readInput = () => null }) {
  const viaProxy = Object.keys(req.headers ?? {}).some((key) => /^(forwarded|x-forwarded-.*)$/i.test(key));
  const local = req.socket?.remoteAddress === "127.0.0.1" &&
    [`127.0.0.1:${LOCAL_PORT}`, `localhost:${LOCAL_PORT}`].includes(req.headers?.host);
  if (enabled !== true || !isEventWindow(nowMs) || !local || viaProxy || req.method !== "GET" || req.url !== EVENT_PATH) {
    return { status: 404, headers: { ...HEADERS, "Content-Type": "text/plain; charset=utf-8" }, body: "Not found" };
  }
  let input = null;
  try { input = readInput(); } catch { /* the empty preview is the only fallback */ }
  return { status: 200, headers: { ...HEADERS, "Content-Type": "text/html; charset=utf-8" }, body: renderEventPreview(input) };
}

function start() {
  const enabled = process.env.CRUX_EVENT_PRE_GRADE_LOCAL === "1";
  if (!enabled || !isEventWindow(Date.now())) {
    console.error("Local Event Pre-grade is disabled or outside 10 December 2026 IST.");
    process.exitCode = 1;
    return;
  }
  const path = process.env.CRUX_EVENT_PRE_GRADE_FILE;
  const server = createServer((req, res) => {
    const page = handleEventRequest(req, { enabled, nowMs: Date.now(), readInput: () => readLocalEventFile(path) });
    res.writeHead(page.status, page.headers);
    res.end(page.body);
  });
  server.listen(LOCAL_PORT, "127.0.0.1", () => console.log(`Local event preview: http://127.0.0.1:${LOCAL_PORT}${EVENT_PATH}`));
  setTimeout(() => server.close(), EVENT_END_MS - Date.now()).unref();
}

if (fileURLToPath(import.meta.url) === process.argv[1]) start();
