import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchPublicGrade } from "./fg1-server";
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
