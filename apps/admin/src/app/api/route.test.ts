// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getToken = vi.hoisted(() => vi.fn());
vi.mock("@clerk/nextjs/server", () => ({ auth: async () => ({ getToken }) }));
import { GET, POST } from "./[...path]/route";

const server = vi.fn();
beforeEach(() => {
  vi.stubEnv("ADMIN_API_URL", "http://backend.internal:9000");
  vi.stubGlobal("fetch", server);
  getToken.mockReset().mockResolvedValue("tok");
  server.mockReset().mockImplementation(async () => new Response('{"a":1}', { status: 200, headers: { "set-cookie": "x=1" } }));
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

const at = (path: string[]) => ({ params: Promise.resolve({ path }) });
const get = (path: string[], query = "") => GET(new Request(`https://site.test/api/x${query}`), at(path));
const post = (headers: Record<string, string>, body = '{"v":1}') => POST(new Request("https://site.test/api/staff", { method: "POST", headers, body }), at(["staff"]));
const JSON_TYPE = { "content-type": "application/json" };
const refused = async (r: Response) => { expect(r.status).toBe(404); expect(server).not.toHaveBeenCalled(); };

describe("the way to the server", () => {
  it("passes path, query and token, and brings status and body back", async () => {
    server.mockResolvedValueOnce(new Response('{"error":{"message":"No"}}', { status: 409 }));
    const r = await get(["projects", "a_1.b-2"], "?state=all&page=1");
    expect(server.mock.calls[0][0]).toBe("http://backend.internal:9000/api/admin/projects/a_1.b-2?state=all&page=1");
    expect(server.mock.calls[0][1]).toMatchObject({ method: "GET", headers: { authorization: "Bearer tok" } });
    expect(r.status).toBe(409);
    expect(await r.json()).toEqual({ error: { message: "No" } });
    expect(r.headers.get("cache-control")).toBe("private, no-store");
  });
  it("is 404 without a token", async () => { getToken.mockResolvedValue(null); await refused(await get(["me"])); });
  it("is 404 without ADMIN_API_URL", async () => { vi.stubEnv("ADMIN_API_URL", ""); await refused(await get(["me"])); });
  it.each(["..", ".", "%2e%2e", "a/b", "../x", "a b", "a?b", "a#b", "a\\b", "", "x".repeat(61)])("is 404 for the path part %j", async (part) => { await refused(await get(["projects", part])); });
  it.each(["cross-site", "same-site", "none"])("refuses a change sent from %s", async (site) => { await refused(await post({ ...JSON_TYPE, "sec-fetch-site": site })); });
  it("refuses a change that is not JSON", async () => {
    await refused(await post({ "content-type": "text/plain", "sec-fetch-site": "same-origin" }));
    await refused(await post({ "content-type": "application/x-www-form-urlencoded" }));
  });
  it("passes the body of a same-origin JSON change", async () => {
    expect((await post({ ...JSON_TYPE, "sec-fetch-site": "same-origin" })).status).toBe(200);
    expect(server.mock.calls[0][1]).toMatchObject({ method: "POST", body: '{"v":1}' });
  });
  it("waits longer for a brief than for anything else", async () => {
    const wait = vi.spyOn(AbortSignal, "timeout");
    await POST(new Request("https://site.test/api/briefs", { method: "POST", headers: JSON_TYPE, body: "{}" }), at(["briefs"]));
    await get(["briefs"]); await post(JSON_TYPE);
    expect(wait.mock.calls.map(([ms]) => ms)).toEqual([58_000, 15_000, 15_000]);
    wait.mockRestore();
  });
  it("passes on no cookie or other header of the browser", async () => {
    const browser = { cookie: "__session=secret", "x-forwarded-for": "1.2.3.4", "user-agent": "B", authorization: "Bearer mine", origin: "https://site.test" };
    await post({ ...browser, ...JSON_TYPE, "sec-fetch-site": "same-origin" });
    await GET(new Request("https://site.test/api/me", { headers: browser }), at(["me"]));
    expect(server.mock.calls[0][1].headers).toEqual({ authorization: "Bearer tok", "content-type": "application/json" });
    expect(server.mock.calls[1][1].headers).toEqual({ authorization: "Bearer tok" });
  });
  it("says plainly that the server did not answer, without its address", async () => {
    server.mockRejectedValueOnce(new Error("connect ECONNREFUSED http://backend.internal:9000"));
    const r = await get(["me"]), text = await r.text();
    expect(r.status).toBe(502);
    expect(JSON.parse(text)).toEqual({ error: { message: "The server did not answer. Try again shortly." } });
    expect(text).not.toMatch(/backend|9000|http/);
  });
});
