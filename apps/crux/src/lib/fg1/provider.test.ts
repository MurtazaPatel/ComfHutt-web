import { describe, expect, it, vi } from "vitest";
import { PublicApiError } from "./api";
import { createSnapshotAdapter, SnapshotUnavailableError } from "./booth";
import { createMockGradePayload, createMockPublicIndex, createMockStats } from "./factories";
import { Fg1DataProvider, OfflineFeatureUnavailableError, type Fg1ReadApi } from "./provider";

function mockApi(overrides: Partial<Fg1ReadApi> = {}): Fg1ReadApi {
  return {
    getIndex: vi.fn().mockResolvedValue(createMockPublicIndex()),
    getGrade: vi.fn().mockRejectedValue(new Error("offline")),
    getStats: vi.fn().mockResolvedValue(createMockStats()),
    getCityCounts: vi.fn().mockResolvedValue([]),
    ...overrides,
  };
}

const payload = createMockGradePayload();
const snapshot = createSnapshotAdapter(createMockPublicIndex(), { payloads: [payload] });

describe("FG1 cached provider and booth fallback", () => {
  it("switches to the bundled snapshot after exactly two consecutive read failures", async () => {
    const api = mockApi({ getIndex: vi.fn().mockRejectedValue(new Error("offline")) });
    const onOffline = vi.fn();
    const provider = new Fg1DataProvider({ api, snapshot, onOffline });

    await expect(provider.getIndex()).rejects.toThrow("offline");
    expect(provider.isOffline).toBe(false);
    const second = await provider.getIndex();
    expect(second).toMatchObject({ source: "booth", offline: true });
    expect(second.data.rows).toHaveLength(1);
    expect(onOffline).toHaveBeenCalledOnce();

    const third = await provider.getIndex();
    expect(third.source).toBe("booth");
    expect(api.getIndex).toHaveBeenCalledTimes(2);
  });

  it("serves grades from the snapshot on the second failed grade read", async () => {
    const api = mockApi();
    const provider = new Fg1DataProvider({ api, snapshot });
    await expect(provider.getGrade("10038")).rejects.toThrow("offline");
    const result = await provider.getGrade("10038");
    expect(result).toMatchObject({ source: "booth", offline: true });
    expect(result.data.payload.project.project_id).toBe("10038");
    expect(api.getGrade).toHaveBeenCalledTimes(2);
  });

  it("stays online when projects are not found, and still notices a real outage afterwards", async () => {
    const missing = new PublicApiError("not_found", "x", { status: 404, retryable: false });
    const getGrade = vi.fn().mockRejectedValueOnce(missing).mockRejectedValueOnce(missing).mockRejectedValueOnce(missing);
    getGrade.mockRejectedValue(new Error("offline"));
    const provider = new Fg1DataProvider({ api: mockApi({ getGrade }), snapshot });
    for (let i = 0; i < 3; i += 1) await expect(provider.getGrade("1")).rejects.toBe(missing);
    expect(provider.isOffline).toBe(false);
    await expect(provider.getGrade("10038")).rejects.toThrow("offline");
    expect((await provider.getGrade("10038")).offline).toBe(true);
  });

  it("does not fetch per keystroke", async () => {
    const api = mockApi();
    const provider = new Fg1DataProvider({ api, snapshot });
    await provider.search("D");
    await provider.search("DE");
    await provider.search("DEMO");
    expect(api.getIndex).toHaveBeenCalledTimes(1);
  });

  it("returns a friendly empty/error state for an empty booth and no fake city counts", async () => {
    const empty = createSnapshotAdapter(createMockPublicIndex([]), { payloads: [] });
    const provider = new Fg1DataProvider({
      api: mockApi({ getIndex: vi.fn().mockRejectedValue(new Error("offline")) }),
      snapshot: empty,
      fixtureMode: false,
    });
    await expect(provider.getIndex()).rejects.toThrow();
    const index = await provider.getIndex();
    expect(index.data.rows).toEqual([]);
    await expect(provider.getGrade("10038")).rejects.toBeInstanceOf(SnapshotUnavailableError);
    await expect(provider.getCityCounts()).rejects.toBeInstanceOf(OfflineFeatureUnavailableError);
  });
});
