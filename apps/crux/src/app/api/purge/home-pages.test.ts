import { afterEach, describe, expect, it, vi } from "vitest";

const { path, tag } = vi.hoisted(() => ({ path: vi.fn(), tag: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: path, revalidateTag: tag }));
import { LAUNCH_PROJECTS } from "@/config/launch-projects";
import { readHome } from "@/lib/ask/home";
import { POST } from "./route";

const SECRET = "test-only-secret-of-32-characters";

/**
 * The chat home holds names and starting points inside the page itself. Next.js drops a stored page when a tag on an answer
 * it was made from is dropped, so what is checked here is that the page and the refresh use the same tags. The whole path,
 * on a built site, is scripts/preview/refresh-check.mjs.
 */
describe("a refresh reaches the chat home", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it("drops the answer the chat home was made from, for each project it shows", async () => {
    const read = vi.fn(async (_url: string, _init?: { next?: { tags?: string[] } }) => Response.json({ reason_code: "temporarily_unavailable" }, { status: 404 }));
    vi.stubGlobal("fetch", read);
    vi.stubEnv("CGM21_PURGE_SECRET", SECRET);
    await readHome("en");
    for (const { id } of LAUNCH_PROJECTS) {
      const tags = read.mock.calls.find(([url]) => url.endsWith(`/grade/${id}`))?.[1]?.next?.tags ?? [];
      tag.mockClear();
      await POST(new Request("http://site.test/api/purge", { method: "POST", headers: { "x-purge-secret": SECRET }, body: JSON.stringify({ paths: [`/p/${id}`] }) }));
      expect(tags).toContain(tag.mock.calls[0]?.[0]);
      tag.mockClear();
      await POST(new Request("http://site.test/api/purge", { method: "POST", headers: { "x-purge-secret": SECRET }, body: JSON.stringify({ all: true }) }));
      expect(tags).toContain(tag.mock.calls[0]?.[0]);
    }
  });
});
