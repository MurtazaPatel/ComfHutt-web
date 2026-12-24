import type { DisplayMode, PublicIndexRow, ShowcaseTag } from "./types";

export const SHOWCASE_CHIP_TAGS = {
  top_grade: "top_grade",
  behind_schedule: "behind_schedule",
  good_price: "good_price",
  near_metro: "near_metro",
} as const satisfies Record<string, ShowcaseTag>;

export type ShowcaseChipId = keyof typeof SHOWCASE_CHIP_TAGS;
export const SHOWCASE_CHIPS = [
  { id: "top_grade", tag: "top_grade" },
  { id: "behind_schedule", tag: "behind_schedule" },
  { id: "good_price", tag: "good_price" },
  { id: "near_metro", tag: "near_metro" },
] as const satisfies readonly { id: ShowcaseChipId; tag: ShowcaseTag }[];

export interface ChipAvailability {
  id: ShowcaseChipId;
  tag: ShowcaseTag;
  count: number;
}

export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLocaleLowerCase("en-IN")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

interface PreparedRow {
  row: PublicIndexRow;
  position: number;
  fields: string[];
  tokens: string[];
}

export interface SearchOptions {
  limit?: number;
  /** Set false when a view should only show publicly graded projects. */
  includeNotGraded?: boolean;
}

function isSubsequence(needle: string, haystack: string): boolean {
  if (needle.length < 2 || needle.length > haystack.length) return false;
  let index = 0;
  for (const char of haystack) {
    if (char === needle[index]) index += 1;
    if (index === needle.length) return true;
  }
  return false;
}

/** Lower is better. Every query token must match at least one field token. */
function tokenCost(queryToken: string, candidateTokens: string[]): number {
  let best = Number.POSITIVE_INFINITY;
  for (const token of candidateTokens) {
    let cost = Number.POSITIVE_INFINITY;
    if (token === queryToken) cost = 0;
    else if (token.startsWith(queryToken)) cost = 4 + (token.length - queryToken.length) / 100;
    else if (token.includes(queryToken)) cost = 12;
    else if (queryToken.length >= 3 && isSubsequence(queryToken, token)) {
      cost = 28 + (token.length - queryToken.length) / 10;
    }
    if (cost < best) best = cost;
  }
  return best;
}

const MODE_RANK: Record<DisplayMode, number> = { lettered: 0, scorecard: 1, not_graded: 2 };

/**
 * Precomputes normalized fields once. Searches then scan compact strings only;
 * there is no fetch, debounce or server work in this path.
 */
export class ProjectSearch {
  private readonly prepared: PreparedRow[];
  private readonly vocabulary: string[];
  private readonly postings = new Map<string, number[]>();

  constructor(rows: readonly PublicIndexRow[]) {
    const postingSets = new Map<string, Set<number>>();
    this.prepared = rows.map((row, position) => {
      const fields = [row.n, row.b ?? "", row.a ?? "", row.d ?? "", row.id].map(normalizeSearchText);
      const tokens = fields.flatMap((field) => field.split(" ").filter(Boolean));
      for (const token of new Set(tokens)) {
        const set = postingSets.get(token) ?? new Set<number>();
        set.add(position);
        postingSets.set(token, set);
      }
      return { row, position, fields, tokens };
    });
    this.vocabulary = [...postingSets.keys()].sort();
    for (const token of this.vocabulary) this.postings.set(token, [...postingSets.get(token)!]);
  }

  private tokenPositions(queryToken: string): Map<number, number> {
    const costs = new Map<number, number>();
    let low = 0;
    let high = this.vocabulary.length;
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (this.vocabulary[middle]! < queryToken) low = middle + 1;
      else high = middle;
    }
    // A prefix always scores better than substring/fuzzy matching. Most searches
    // therefore touch only their posting lists, not every token in the corpus.
    for (let index = low; index < this.vocabulary.length; index += 1) {
      const token = this.vocabulary[index]!;
      if (!token.startsWith(queryToken)) break;
      const cost = token === queryToken ? 0 : 4 + (token.length - queryToken.length) / 100;
      for (const position of this.postings.get(token)!) {
        if ((costs.get(position) ?? Infinity) > cost) costs.set(position, cost);
      }
    }
    if (costs.size > 0) return costs;

    // Typo fallback: inspect each unique token once, then use its postings.
    for (const token of this.vocabulary) {
      const cost = tokenCost(queryToken, [token]);
      if (!Number.isFinite(cost)) continue;
      for (const position of this.postings.get(token)!) {
        if ((costs.get(position) ?? Infinity) > cost) costs.set(position, cost);
      }
    }
    return costs;
  }

  search(query: string, options: SearchOptions = {}): PublicIndexRow[] {
    const normalized = normalizeSearchText(query).slice(0, 100);
    if (!normalized) return [];
    const queryTokens = normalized.split(" ");
    const limit = Math.max(1, Math.min(100, Math.floor(options.limit ?? 20)));
    const includeNotGraded = options.includeNotGraded ?? true;
    let candidates: Map<number, number> | undefined;

    for (const queryToken of queryTokens) {
      const positions = this.tokenPositions(queryToken);
      if (!candidates) candidates = positions;
      else {
        const next = new Map<number, number>();
        const [small, large] = candidates.size <= positions.size ? [candidates, positions] : [positions, candidates];
        for (const [position, score] of small) {
          const other = large.get(position);
          if (other !== undefined) next.set(position, score + other);
        }
        candidates = next;
      }
      if (candidates.size === 0) return [];
    }

    const matches: { row: PublicIndexRow; position: number; score: number }[] = [];
    for (const [position, baseScore] of candidates ?? []) {
      const entry = this.prepared[position]!;
      if (!includeNotGraded && entry.row.m === "not_graded") continue;
      let score = baseScore;
      const [name, builder, area, district, id] = entry.fields;
      if (id === normalized) score -= 10_000;
      if (name === normalized) score -= 2_000;
      else if (name.startsWith(normalized)) score -= 500;
      else if (name.includes(normalized)) score -= 250;
      if (builder.includes(normalized)) score -= 100;
      if (area.startsWith(normalized)) score -= 140;
      else if (area.includes(normalized)) score -= 80;
      if (district.includes(normalized)) score -= 60;
      score -= Math.min(1_000, Math.max(0, entry.row.w)) / 10_000;
      matches.push({ row: entry.row, position, score });
    }

    matches.sort((a, b) =>
      a.score - b.score ||
      MODE_RANK[a.row.m] - MODE_RANK[b.row.m] ||
      b.row.w - a.row.w ||
      a.position - b.position,
    );
    return matches.slice(0, limit).map((match) => match.row);
  }
}

export function createProjectSearch(rows: readonly PublicIndexRow[]): ProjectSearch {
  return new ProjectSearch(rows);
}

export function searchProjects(
  rows: readonly PublicIndexRow[],
  query: string,
  options: SearchOptions = {},
): PublicIndexRow[] {
  return createProjectSearch(rows).search(query, options);
}

/** Tag filtering is exact and never offers not-graded projects in a showcase. */
export function filterByTag(rows: readonly PublicIndexRow[], tag: ShowcaseTag): PublicIndexRow[] {
  return rows.filter((row) => row.m !== "not_graded" && row.t.includes(tag));
}

export function filterByChip(rows: readonly PublicIndexRow[], chip: ShowcaseChipId): PublicIndexRow[] {
  return filterByTag(rows, SHOWCASE_CHIP_TAGS[chip]);
}

export function getChipAvailability(rows: readonly PublicIndexRow[]): ChipAvailability[] {
  return SHOWCASE_CHIPS.map((chip) => ({ ...chip, count: filterByChip(rows, chip.id).length }));
}

/** WB-01: zero-count chips are omitted rather than rendering an empty result set. */
export function getVisibleChips(rows: readonly PublicIndexRow[]): ChipAvailability[] {
  return getChipAvailability(rows).filter((chip) => chip.count > 0);
}

export interface SurpriseOptions {
  tag?: ShowcaseTag;
  rng?: () => number;
}

/** Lettered first, then scorecard. No network request and no not-graded fallback. */
export function pickSurprise(rows: readonly PublicIndexRow[], options: SurpriseOptions = {}): PublicIndexRow | null {
  const tagged = options.tag ? filterByTag(rows, options.tag) : rows.filter((row) => row.m !== "not_graded");
  const pool = [tagged.filter((row) => row.m === "lettered"), tagged.filter((row) => row.m === "scorecard")].find(
    (candidate) => candidate.length > 0,
  );
  if (!pool) return null;
  const rng = options.rng ?? Math.random;
  const weights = pool.map((row) => (Number.isFinite(row.w) && row.w > 0 ? row.w : 0));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const random = Math.min(1 - Number.EPSILON, Math.max(0, rng()));
  if (total <= 0) return pool[Math.min(pool.length - 1, Math.floor(random * pool.length))] ?? null;
  let cursor = random * total;
  for (let index = 0; index < pool.length; index += 1) {
    cursor -= weights[index] ?? 0;
    if (cursor < 0) return pool[index] ?? null;
  }
  return pool[pool.length - 1] ?? null;
}
