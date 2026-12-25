import { PublicApiError, publicApi } from "./api";
import {
  boothSnapshot,
  fixtureSnapshot,
  fixturesEnabled,
  SnapshotUnavailableError,
  type SnapshotAdapter,
} from "./booth";
import {
  createProjectSearch,
  filterByChip,
  getVisibleChips,
  pickSurprise,
  type ChipAvailability,
  type SearchOptions,
  type ShowcaseChipId,
  type SurpriseOptions,
} from "./search";
import { applyScorecardRulesToIndex } from "./sunset";
import type { PublicIndex, PublicIndexRow, PublicStats } from "./types";
import type { CityCount, GradeResponse } from "./validation";

export type DataSource = "api" | "booth" | "fixture";
export interface ProviderResult<T> {
  data: T;
  source: DataSource;
  offline: boolean;
}

export interface Fg1ReadApi {
  getIndex(options?: { nowMs?: number }): Promise<PublicIndex>;
  getGrade(projectId: string, options?: { scorecardLive?: boolean; nowMs?: number }): Promise<GradeResponse>;
  getStats(options?: { nowMs?: number }): Promise<PublicStats>;
  getCityCounts(): Promise<CityCount[]>;
}

export interface Fg1ProviderOptions {
  api?: Fg1ReadApi;
  snapshot?: SnapshotAdapter;
  /** Test-only explicit override. Production reads NEXT_PUBLIC_CGM21_USE_FIXTURES. */
  fixtureMode?: boolean;
  now?: () => number;
  indexTtlMs?: number;
  onOffline?: () => void;
}

export class OfflineFeatureUnavailableError extends Error {
  readonly name = "OfflineFeatureUnavailableError";
  readonly offline = true;

  constructor(message = "This needs an internet connection. Please reconnect and try again.") {
    super(message);
  }
}

/**
 * One in-memory index per tab. Two consecutive failed API reads latch booth mode;
 * successful API reads reset the failure count. No visitor data is persisted.
 */
export class Fg1DataProvider {
  private readonly api: Fg1ReadApi;
  private readonly snapshot: SnapshotAdapter;
  private readonly fixtureMode: boolean;
  private readonly now: () => number;
  private readonly indexTtlMs: number;
  private readonly onOffline: (() => void) | undefined;
  private cachedIndex: PublicIndex | undefined;
  private indexExpiresAt = 0;
  private indexFlight: Promise<ProviderResult<PublicIndex>> | undefined;
  private searchIndex: PublicIndex | undefined;
  private searchEngine: ReturnType<typeof createProjectSearch> | undefined;
  private consecutiveFailures = 0;
  private offline = false;

  constructor(options: Fg1ProviderOptions = {}) {
    this.api = options.api ?? publicApi;
    this.fixtureMode = options.fixtureMode ?? fixturesEnabled();
    this.snapshot = options.snapshot ?? (this.fixtureMode ? fixtureSnapshot : boothSnapshot);
    this.now = options.now ?? Date.now;
    this.indexTtlMs = options.indexTtlMs ?? 60 * 60_000;
    this.onOffline = options.onOffline;
  }

  private readonly indexListeners = new Set<() => void>();

  get isOffline(): boolean {
    return this.offline;
  }

  get source(): DataSource {
    return this.fixtureMode ? "fixture" : this.offline ? "booth" : "api";
  }

  private result<T>(data: T, source: DataSource = this.source): ProviderResult<T> {
    return { data, source, offline: source === "booth" };
  }

  private async fromSnapshot<T>(read: (snapshot: SnapshotAdapter) => Promise<T>): Promise<ProviderResult<T>> {
    const data = await read(this.snapshot);
    return this.result(data, this.snapshot.kind);
  }

  private readFailed(error: unknown): void {
    if (error instanceof PublicApiError && error.kind === "not_found") {
      // The service answered: this project is not there. That is not a lost connection.
      this.readSucceeded();
      return;
    }
    this.consecutiveFailures += 1;
    if (this.consecutiveFailures < 2 || this.offline) return;
    this.offline = true;
    this.cachedIndex = undefined;
    this.indexExpiresAt = 0;
    try {
      this.onOffline?.();
    } catch {
      // Analytics must never break the data fallback.
    }
    void error;
  }

  private readSucceeded(): void {
    this.consecutiveFailures = 0;
  }

  async getIndex(): Promise<ProviderResult<PublicIndex>> {
    if (this.fixtureMode || this.offline) return this.fromSnapshot((snapshot) => snapshot.getIndex(this.now()));
    if (this.cachedIndex && this.now() < this.indexExpiresAt) {
      // Re-apply the clock rule even when a cached index crosses the D-34 boundary.
      return this.result(applyScorecardRulesToIndex(this.cachedIndex, this.now()));
    }
    if (this.indexFlight) return this.indexFlight;

    this.indexFlight = (async () => {
      try {
        const index = await this.api.getIndex({ nowMs: this.now() });
        this.readSucceeded();
        this.cachedIndex = index;
        this.indexExpiresAt = this.now() + this.indexTtlMs;
        return this.result(index, "api");
      } catch (error) {
        this.readFailed(error);
        if (this.offline) return this.fromSnapshot((snapshot) => snapshot.getIndex(this.now()));
        throw error;
      } finally {
        this.indexFlight = undefined;
      }
    })();
    return this.indexFlight;
  }

  async getGrade(projectId: string): Promise<ProviderResult<GradeResponse>> {
    const index = await this.getIndex();
    if (index.source !== "api") {
      return this.fromSnapshot((snapshot) => snapshot.getGrade(projectId, this.now()));
    }
    try {
      const grade = await this.api.getGrade(projectId, {
        scorecardLive: index.data.scorecard_live,
        nowMs: this.now(),
      });
      this.readSucceeded();
      this.noteGrade(grade);
      return this.result(grade, "api");
    } catch (error) {
      this.readFailed(error);
      if (this.offline) return this.fromSnapshot((snapshot) => snapshot.getGrade(projectId, this.now()));
      throw error;
    }
  }

  /**
   * The list is kept for an hour, a grade is read fresh. When a project has been graded again since the list
   * was read, its row follows the grade, so the list and the page never show two different results.
   */
  private noteGrade({ payload }: GradeResponse): void {
    const index = this.cachedIndex;
    const row = index?.rows.find((item) => item.id === payload.project.project_id);
    if (!index || !row || (row.g === payload.grade_letter && row.m === payload.display_mode && (row.ga === undefined || row.ga === payload.graded_at))) return;
    this.cachedIndex = { ...index, rows: index.rows.map((item) => (item === row ? { ...row, g: payload.grade_letter, m: payload.display_mode, ...(row.ga === undefined ? {} : { ga: payload.graded_at, ra: payload.records_checked_at }) } : item)) };
    this.indexListeners.forEach((listener) => listener());
  }

  /** Called when a row in the list has changed under someone's eyes. */
  onIndexChange(listener: () => void): () => void {
    this.indexListeners.add(listener);
    return () => this.indexListeners.delete(listener);
  }

  async getStats(): Promise<ProviderResult<PublicStats>> {
    if (this.fixtureMode || this.offline) return this.fromSnapshot((snapshot) => snapshot.getStats(this.now()));
    try {
      const stats = await this.api.getStats({ nowMs: this.now() });
      this.readSucceeded();
      return this.result(stats, "api");
    } catch (error) {
      this.readFailed(error);
      if (this.offline) return this.fromSnapshot((snapshot) => snapshot.getStats(this.now()));
      throw error;
    }
  }

  async getCityCounts(): Promise<CityCount[]> {
    if (this.fixtureMode || this.offline) throw new OfflineFeatureUnavailableError();
    try {
      const cities = await this.api.getCityCounts();
      this.readSucceeded();
      return cities;
    } catch (error) {
      this.readFailed(error);
      if (this.offline) throw new OfflineFeatureUnavailableError();
      throw error;
    }
  }

  private engine(index: PublicIndex): ReturnType<typeof createProjectSearch> {
    if (this.searchIndex !== index || !this.searchEngine) {
      this.searchIndex = index;
      this.searchEngine = createProjectSearch(index.rows);
    }
    return this.searchEngine;
  }

  /** After the initial index load, repeated keystrokes perform no requests. */
  async search(query: string, options: SearchOptions = {}): Promise<ProviderResult<PublicIndexRow[]>> {
    const index = await this.getIndex();
    return { ...index, data: this.engine(index.data).search(query, options) };
  }

  async getChip(chip: ShowcaseChipId): Promise<ProviderResult<PublicIndexRow[]>> {
    const index = await this.getIndex();
    return { ...index, data: filterByChip(index.data.rows, chip) };
  }

  async getVisibleChips(): Promise<ProviderResult<ChipAvailability[]>> {
    const index = await this.getIndex();
    return { ...index, data: getVisibleChips(index.data.rows) };
  }

  async surprise(options: SurpriseOptions = {}): Promise<ProviderResult<PublicIndexRow | null>> {
    const index = await this.getIndex();
    return { ...index, data: pickSurprise(index.data.rows, options) };
  }

  /** Explicit user retry; stay in booth mode unless the API index succeeds. */
  async retryOnline(): Promise<ProviderResult<PublicIndex>> {
    if (this.fixtureMode) return this.getIndex();
    this.cachedIndex = undefined;
    this.indexExpiresAt = 0;
    this.consecutiveFailures = this.offline ? 1 : 0;
    this.offline = false;
    return this.getIndex();
  }

  /** Clear only in-memory public data, primarily for tests and route teardown. */
  reset(): void {
    this.cachedIndex = undefined;
    this.indexExpiresAt = 0;
    this.indexFlight = undefined;
    this.searchIndex = undefined;
    this.searchEngine = undefined;
    this.consecutiveFailures = 0;
    this.offline = false;
  }
}

export function createFg1DataProvider(options: Fg1ProviderOptions = {}): Fg1DataProvider {
  return new Fg1DataProvider(options);
}

let defaultProvider: Fg1DataProvider | undefined;
export function getFg1DataProvider(): Fg1DataProvider {
  defaultProvider ??= createFg1DataProvider();
  return defaultProvider;
}

export function isSnapshotError(error: unknown): error is SnapshotUnavailableError | OfflineFeatureUnavailableError {
  return error instanceof SnapshotUnavailableError || error instanceof OfflineFeatureUnavailableError;
}
