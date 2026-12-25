import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { path, tag } = vi.hoisted(() => ({ path: vi.fn(), tag: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: path, revalidateTag: tag }));
import { POST } from "./route";

const SECRET = "test-only-secret-of-32-characters";
const send = (body: unknown, secret: string | null = SECRET) =>
  POST(new Request("http://site.test/api/purge", { method: "POST", headers: secret === null ? {} : { "x-purge-secret": secret }, body: typeof body === "string" ? body : JSON.stringify(body) }));

describe("page refresh for the backend", () => {
  beforeEach(() => { vi.stubEnv("CGM21_PURGE_SECRET", SECRET); });
  afterEach(() => { vi.unstubAllEnvs(); path.mockClear(); tag.mockClear(); });

  it("does not exist until a long secret is set", async () => {
    for (const weak of ["", "short"]) {
      vi.stubEnv("CGM21_PURGE_SECRET", weak);
      expect((await send({ all: true }, weak)).status).toBe(404);
    }
    expect(tag).not.toHaveBeenCalled();
  });

  it("refuses a missing or wrong secret and drops nothing", async () => {
    for (const secret of [null, "", "x", SECRET.toUpperCase(), `${SECRET}x`]) expect((await send({ all: true }, secret)).status).toBe(403);
    expect(tag).not.toHaveBeenCalled();
    expect(path).not.toHaveBeenCalled();
  });

  it("drops one project's page and its stored answer at once", async () => {
    expect((await send({ paths: ["/p/17012"] })).status).toBe(200);
    expect(tag).toHaveBeenCalledWith("grade-17012", { expire: 0 });
    expect(path.mock.calls).toEqual([["/p/17012"], ["/gu/p/17012"]]);
  });

  it("drops everything after a regrade", async () => {
    expect((await send({ all: true })).status).toBe(200);
    expect(tag).toHaveBeenCalledWith("grades", { expire: 0 });
    expect(path).toHaveBeenCalledWith("/", "layout");
  });

  it("accepts only project pages, and does none when one is wrong", async () => {
    const many = Array.from({ length: 51 }, (_, i) => `/p/${i + 1}`);
    for (const body of ["not json", {}, { paths: [] }, { paths: many }, { paths: ["/p/1", "/p/[id]"] }, { paths: ["/p/1/../x"] }, { paths: [7] }]) expect((await send(body)).status).toBe(400);
    expect(tag).not.toHaveBeenCalled();
  });
});
