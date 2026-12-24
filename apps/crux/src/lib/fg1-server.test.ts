import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchPublicGrade, fetchPublicTexts } from "./fg1-server";
import { createMockGradePayload } from "./fg1/factories";

const respond = (body: unknown, status = 200) => {
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
    new Response(JSON.stringify(body), { status }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

describe("signed-out property route grade fetch", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("carries the exact validated API letter to the page without authorization", async () => {
    const payload = createMockGradePayload();
    const fetchMock = respond({ status: "graded", display_mode: "lettered", payload });
    await expect(fetchPublicGrade(payload.project.project_id)).resolves.toMatchObject({
      kind: "graded",
      payload: { grade_letter: payload.grade_letter },
    });
    expect(fetchMock.mock.calls[0]?.[0]).toMatch(new RegExp(`/cgm21/public/grade/${payload.project.project_id}$`));
    expect(fetchMock.mock.calls[0]?.[1]?.headers).toEqual({ Accept: "application/json" });
  });

  it.each([null, "A", undefined])("does not show an absent or mismatched API letter (%s)", async (gradeLetter) => {
    const payload = createMockGradePayload({ contracts_version: "2.1.4" });
    respond({ status: "graded", display_mode: "lettered", payload: { ...payload, grade_letter: gradeLetter } });
    await expect(fetchPublicGrade(payload.project.project_id)).resolves.toEqual({ kind: "unavailable" });
  });

  it("does not show a valid letter for the wrong route identity", async () => {
    respond({ status: "graded", display_mode: "lettered", payload: createMockGradePayload() });
    await expect(fetchPublicGrade("8888888")).resolves.toEqual({ kind: "unavailable" });
  });

  it("renders intentional suppression without exposing the payload", async () => {
    const payload = createMockGradePayload();
    respond({ reason_code: "temporarily_unavailable", payload }, 404);
    const result = await fetchPublicGrade(payload.project.project_id);
    expect(result.kind).toBe("suppressed");
    expect(result).not.toHaveProperty("payload");
  });
});

describe("a record's sentences in Gujarati", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
  const body = { project_id: "1", lang: "gu", graded_at: "2026-10-01T00:00:00Z", texts: { DEMO: "ડેમો" } };

  it("are stored by grade under the grade's own tags, so a regrade never meets the old ones", async () => {
    const fetchMock = respond(body);
    await expect(fetchPublicTexts("1", body.graded_at)).resolves.toEqual({ DEMO: "ડેમો" });
    // An unstored request would turn the stored page into one the refresh cannot renew.
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ next: { revalidate: 3600, tags: ["grades", "grade-1"] }, headers: { "X-Graded-At": body.graded_at } });
    expect(fetchMock.mock.calls[0]?.[1]).not.toHaveProperty("cache");
    respond(body);
    await expect(fetchPublicTexts("1", "2026-11-01T00:00:00Z")).resolves.toBeNull();
    expect(vi.mocked(fetch)).toHaveBeenCalledTimes(1);
  });
});
