import { vi } from "vitest";
import { createKept } from "../../scripts/preview/kept.mjs";

interface Answer { status: number; body: unknown }
type Kept = (request: { method: string; path: string; query: URLSearchParams; token: string | null; body: unknown }) => Answer;

/** The account service for tests. Set `down` for no connection, `missing` for a server without the tables. */
export function keptServer(names: Record<string, string> = {}) {
  const hidden = new Set<string>();
  const kept = (createKept as (lookup: (id: string) => object | null) => Kept)((id) => (hidden.has(id) ? null : { name: names[id] ?? `DEMO ${id}`, builder: "DEMO", area: "DEMO" }));
  const calls: { method: string; path: string; token: string | null; body: unknown }[] = [];
  const server = {
    hidden, calls, down: false, missing: false,
    /** Another device of the same person. */
    as: (token: string, method: string, path: string, body?: unknown) => {
      const url = new URL(path, "http://test.invalid");
      return (kept({ method, path: url.pathname === "/" ? "" : url.pathname, query: url.searchParams, token, body }).body as { data: never }).data;
    },
    install() {
      vi.stubGlobal("fetch", vi.fn(async (input: string, init: RequestInit = {}) => {
        const at = String(input).indexOf("/crux/kept");
        if (at < 0 || server.down) throw new TypeError("Failed to fetch");
        const url = new URL(String(input).slice(at + "/crux/kept".length), "http://test.invalid");
        const token = new Headers(init.headers).get("Authorization")?.replace("Bearer ", "") ?? null;
        const request = { method: init.method ?? "GET", path: url.pathname === "/" ? "" : url.pathname, token, body: init.body ? JSON.parse(String(init.body)) as unknown : undefined };
        calls.push(request);
        const { status, body } = server.missing ? { status: 503, body: { success: false, error: { code: "KEPT_UNAVAILABLE" } } } : kept({ ...request, query: url.searchParams });
        return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
      }));
    },
  };
  return server;
}
