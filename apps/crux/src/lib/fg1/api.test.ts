import { describe, expect, it, vi } from "vitest";
import { createPublicApiClient, PublicApiError } from "./api";
import { createMockGradePayload } from "./factories";

describe("CGM-2.1 public API client", () => {
  it("returns the public payload from a 404 not_graded response", async () => {
    const payload = createMockGradePayload({
      public_status: "not_graded_yet",
      display_mode: "not_graded",
      grade_letter: null,
      not_graded_reason: "Not enough checked records yet.",
      overall: {
        band: null,
        score: null,
        output_level: "partial",
        summary: "DEMO ONLY — synthetic test data",
        confidence: 0,
      },
    });
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: { code: "not_graded", message: payload.not_graded_reason, retryable: false },
          reason_code: "not_enough_records",
          status: "not_graded_yet",
          display_mode: "not_graded",
          payload,
        }),
        { status: 404, headers: { "Content-Type": "application/json" } },
      ),
    );
    const api = createPublicApiClient({ baseUrl: "https://api.example.test/api", fetchFn: fetchMock });
    const grade = await api.getGrade("10038");

    expect(grade.status).toBe("not_graded");
    expect(grade.display_mode).toBe("not_graded");
    expect(grade.payload.project.project_id).toBe("10038");
    expect(grade.status === "not_graded" && grade.reason_code).toBe("not_enough_records");
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://api.example.test/api/cgm21/public/grade/10038");
  });

  it("keeps other 404s as typed friendly errors", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ error: { code: "not_found" }, reason_code: "not_in_records" }), { status: 404 }),
    );
    const api = createPublicApiClient({ baseUrl: "https://api.example.test/api", fetchFn: fetchMock });
    const error = await api.getGrade("10038").catch((value: unknown) => value);
    expect(error).toBeInstanceOf(PublicApiError);
    expect(error).toMatchObject({ kind: "not_found", options: { reasonCode: "not_in_records" } });
  });

  it("rejects a valid letter returned for a different catalog project", async () => {
    const payload = createMockGradePayload();
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ status: "graded", display_mode: "lettered", payload }), { status: 200 }),
    );
    const api = createPublicApiClient({ baseUrl: "https://api.example.test/api", fetchFn: fetchMock });
    await expect(api.getGrade("10039")).rejects.toMatchObject({ options: { code: "CGM21_INVALID_RESPONSE" } });
  });

  it("does not make a request for invalid private-form input", async () => {
    const fetchMock = vi.fn<typeof fetch>();
    const api = createPublicApiClient({ baseUrl: "https://api.example.test/api", fetchFn: fetchMock });
    await expect(api.postWaitlist({ city: "Ahmedabad", email: "not-an-email", consent: true })).rejects.toMatchObject({
      kind: "validation",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
