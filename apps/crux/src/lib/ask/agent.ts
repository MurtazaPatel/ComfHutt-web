import { publicApiEndpoint } from "@/lib/fg1/api";
import { isTeam } from "@/lib/team";
import type { BuyerNeed, CheckCode } from "@/lib/fg1/types";
import { formatDate, safeHttpUrl } from "@/components/fg1/format";
import { isPass, type Allowance, type HighMonth, type Limited } from "./allowance";
import { formatOf, MAX_COLUMNS, MAX_ROWS, sectionOf, webAddress, type AnswerTable, type Line, type WebSource } from "./answer-format";
import type { AnswerSource } from "./answers";
import { EFFORTS, type Effort } from "./effort";
import type { LanguageTag } from "./language";
import type { Words } from "./words/en";

/**
 * The answering service, as the browser sees it: one question goes out, checked statements come back one by one.
 *
 * Everything that arrives is treated as untrusted text. It is measured, cleaned of control characters and shown
 * as plain text; nothing here can put markup, a script or an unsafe link on the page. The browser never sends
 * earlier messages: `thread` is a sealed token the service gave us, passed back as it came.
 */
export type QuoteAbout = { type: "text" } | { type: "check"; check_id: CheckCode } | { type: "item"; name: string };

export interface AgentRequest {
  message: string;
  projectId: string | null;
  thread: string | null;
  quote?: { text: string; about: QuoteAbout; projectId: string | null } | null;
  need?: BuyerNeed | null;
  mode?: "ask" | "check_claims";
  effort?: Effort;
  /** The language to answer in. */
  lang: LanguageTag;
  /** The service's own count of today's questions, as it came. */
  visitor?: string | null;
  /** The saved answer this one takes the place of. Known only where answers are saved. */
  replaces?: string | null;
  /** The session key of whoever is signed in, for this service only. Without one the question is asked all the same. */
  token?: string | null;
}

/**
 * What became of the answer in the person's saved chats. off: they switched saving off. full: no room for another
 * chat. long: no room in this one. late: not known yet.
 */
export type KeptAnswer = { saved: true; chatId: string; turnId: string } | { saved: false; reason: "signed_out" | "off" | "full" | "long" | "failed" | "late" };

/**
 * One line of an answer, or one table. `record` rests on a stored record; with no sources, the page says that none was
 * given. `general` is common knowledge. `view` is an expert's reading of the record. `web` was found on the internet.
 * `talk` is a greeting or a question back, and anything of a kind this page does not know.
 */
export interface AgentStatement extends Line {
  label: string | null;
  /** Empty for a table. */
  text: string;
  web: WebSource[];
  /** Shown from the records while the AI was still thinking. */
  early?: true;
}

export type ClaimResult = "matches" | "differs" | "partly_checked" | "not_on_record" | "cannot_check";

export interface AgentClaim {
  id: string;
  said: string;
  result: ClaimResult;
  filed: string | null;
  source: string | null;
  asOf: string | null;
  note: string | null;
  askBuilder: string | null;
}

/** `used` is null when no AI wrote anything; `off` when nothing was switched off. */
export interface AnsweredLevel { used: Effort | null; off: Effort | null }

export interface AgentDone {
  outcome: "answered" | "declined" | "unavailable";
  thread: string | null;
  projectId: string | null;
  notice: string | null;
  visitor: string | null;
  /** Until when the pass is worth keeping, if that is longer than today. */
  visitorUntil: string | null;
  allowance: Allowance | null;
  /** Told only when the question had to do with it. */
  high: HighMonth | null;
  /** Set when the question needed the AI and could not have it. What the record says was still given. */
  limited: Limited | null;
  /** The level that wrote the answer, and the one asked for when it is switched off. Null from an older server. */
  level: AnsweredLevel | null;
  /** Null when the service says nothing about saving. */
  kept: KeptAnswer | null;
}

/** A question to ask next, and how many free questions it takes at the level just used. None when the record answers it. */
export interface FollowUp { text: string; uses: number }

/** The closing event, and whether anything before it could not be read. */
export type AgentResult = AgentDone & { unread: boolean };

export type AgentEvent =
  | { type: "status"; text: string }
  | { type: "statement"; statement: AgentStatement }
  /** Facts from the records, shown in a box of their own while the AI thinks. They are not the answer. */
  | { type: "facts"; items: AgentStatement[] }
  | { type: "claim"; claim: AgentClaim }
  | { type: "follow_ups"; items: FollowUp[] }
  /** Comes before a High answer, so that one which is stopped is known all the same. */
  | { type: "pass"; pass: string; until: string };

/**
 * off: the chat is switched off. limited: too many questions at once. daily: today's free questions are used.
 * busy: no room right now. network: could not reach it. dropped: cut off part way. slow: nothing came in time.
 * refused: the question itself was not accepted.
 */
export type FailureKind = "off" | "limited" | "daily" | "busy" | "network" | "dropped" | "slow" | "refused";

export class AgentError extends Error {
  readonly name = "AgentError";
  constructor(readonly kind: FailureKind, readonly retryAfterS: number | null = null) {
    super(kind);
  }
}

/** Nothing at all for this long and the wait is given up. The service sends a sign of life every ten seconds, so this is a real stall. */
const SILENT_MS = 45_000;
/**
 * High thinks for a minute or more, and the service itself ends every answer by about 225 s (LEVELS.high in its answer-types.ts). This must be
 * longer, so that the reader gets the service's own ending, and shorter than the 240 s after which Azure cuts a request.
 */
export const LONGEST_MS = 235_000;
const MAX_BYTES = 512_000;
const MAX_ITEMS = 120;
const MAX_FACTS = 8;
/** Events that carry part of an answer. A new kind of event we do not know yet is no loss to the reader. */
const KNOWN = new Set(["statement", "table", "facts", "claim", "done"]);

/** Control characters, and the ones that can make text read in a false order. Joiners stay: Gujarati and Hindi need them. */
const UNSAFE = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;

type Fields = Record<string, unknown>;
const isFields = (value: unknown): value is Fields => typeof value === "object" && value !== null && !Array.isArray(value);
const words = (value: unknown, max: number): string | null => {
  if (typeof value !== "string") return null;
  const clean = value.replace(UNSAFE, "").trim();
  return clean ? clean.slice(0, max) : null;
};
const projectId = (value: unknown): string | null => (typeof value === "string" && /^\d{1,10}$/.test(value) ? value : null);
/** A bare date is written the way every other date on the page is. */
const dated = (value: string, language: Words): string => value.replace(/\b\d{4}-\d{2}-\d{2}(?:T[\d:.]+Z)?\b/g, (date) => formatDate(date, language));

const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const readSources = (value: unknown, language: Words): AnswerSource[] => list(value).slice(0, 6).flatMap((item): AnswerSource[] => {
  const name = isFields(item) ? words(item.name, 200) : null;
  return name && isFields(item) ? [{ name, dated: dated(words(item.dated, 80) ?? "", language), url: safeHttpUrl(words(item.url, 600)) }] : [];
});
const readWeb = (value: unknown, language: Words): WebSource[] => list(value).slice(0, 4).flatMap((item): WebSource[] => {
  const address = isFields(item) ? webAddress(words(item.url, 2000)) : null;
  if (!address || !isFields(item)) return [];
  const seen = words(item.seen_at, 40);
  return [{ ...address, title: words(item.title, 200) ?? address.site, seenAt: seen && !Number.isNaN(Date.parse(seen)) ? formatDate(seen, language) : null }];
});

export function readStatement(data: Fields, language: Words): AgentStatement | null {
  const text = words(data.text, 2000);
  if (!text || typeof data.kind !== "string") return null;
  const kind = data.kind === "record" || data.kind === "general" || data.kind === "view" || data.kind === "web" ? data.kind : "talk";
  const web = kind === "web";
  return {
    kind, label: words(data.label, 120), text, projectId: projectId(data.project_id),
    // What comes from the internet stands under its own heading, whatever part it was sent for.
    section: web ? "web" : sectionOf(data.section), format: formatOf(data.format),
    sources: web ? [] : readSources(data.sources, language), web: web ? readWeb(data.sources, language) : [], table: null,
    ...(data.early === true && { early: true as const }),
  };
}

/** The whole table or none of it: a row with a cell missing would put a fact under the wrong name. */
export function readTable(data: Fields, language: Words): AgentStatement | null {
  const cells = (value: unknown): string[] => list(value).map((cell) => dated(words(typeof cell === "number" ? String(cell) : cell, 300) ?? "", language));
  const columns = cells(data.columns);
  const rows = list(data.rows).map(cells);
  if (columns.length < 2 || columns.length > MAX_COLUMNS || rows.length === 0 || rows.length > MAX_ROWS || rows.some((row) => row.length !== columns.length)) return null;
  const table: AnswerTable = { columns, rows };
  return { kind: "record", label: null, text: "", projectId: null, section: sectionOf(data.section) ?? "compare", format: "text", sources: readSources(data.sources, language), web: [], table };
}
/** A saved chat keeps its tables among its lines, each at its place. */
export const readLine = (data: Fields, language: Words): AgentStatement | null => ("columns" in data ? readTable(data, language) : readStatement(data, language));

const RESULTS: Record<string, ClaimResult> = {
  matches: "matches", differs: "differs", partly_checked: "partly_checked", not_on_record: "not_on_record", cannot_check: "cannot_check",
};

export function readClaim(data: Fields, language: Words): AgentClaim | null {
  const said = words(data.said, 400);
  const result = typeof data.result === "string" && Object.hasOwn(RESULTS, data.result) ? RESULTS[data.result]! : null;
  if (!said || !result) return null;
  const source = isFields(data.source) ? words(data.source.name, 200) : words(data.source, 200);
  const asOf = words(data.as_of, 80);
  const rawFiled = words(data.filed, 400);
  const filed = rawFiled && dated(rawFiled, language);
  // "Matches" and "differs" compare two things. Without the filed one there is nothing to compare.
  if ((result === "matches" || result === "differs") && !filed) return null;
  return { id: words(data.id, 80) ?? said, said, result, filed, source, asOf: asOf && dated(asOf, language), note: words(data.note, 600), askBuilder: words(data.ask_builder, 400) };
}

const UNSAVED = ["signed_out", "off", "full", "long", "failed", "late"] as const;
export function readKept(value: unknown): KeptAnswer | null {
  if (!isFields(value)) return null;
  const { saved, chat_id: chatId, turn_id: turnId, reason } = value;
  if (saved === true) return typeof chatId === "string" && typeof turnId === "string" ? { saved, chatId, turnId } : null;
  const known = UNSAVED.find((item) => item === reason);
  return saved === false && known ? { saved, reason: known } : null;
}

const count = (value: unknown, least = 0): number | null => (typeof value === "number" && Number.isInteger(value) && value >= least && value <= 10_000 ? value : null);
const when = (value: unknown): string | null => {
  const text = words(value, 40);
  return text && !Number.isNaN(Date.parse(text)) ? text : null;
};
/** The whole of it, or nothing: half a count would say something untrue. */
export function readAllowance(value: unknown): Allowance | null {
  if (!isFields(value) || !isFields(value.uses)) return null;
  const left = count(value.left), perDay = count(value.per_day, 1);
  const instant = count(value.uses.instant), medium = count(value.uses.medium), high = count(value.uses.high);
  const resetsAt = words(value.resets_at, 40);
  if (left === null || perDay === null || instant === null || medium === null || high === null || !resetsAt || Number.isNaN(Date.parse(resetsAt))) return null;
  return { left, perDay, uses: { instant, medium, high }, resetsAt };
}

export function readHigh(value: unknown): HighMonth | null {
  if (!isFields(value)) return null;
  const left = count(value.left), perMonth = count(value.per_month), resetsAt = when(value.resets_at);
  if ((left === null && value.left !== null) || perMonth === null || !resetsAt) return null;
  return { left, perMonth, resetsAt, signIn: value.sign_in === true };
}

function readLevel(value: unknown): AnsweredLevel | null {
  if (!isFields(value)) return null;
  const known = (level: unknown) => EFFORTS.find((effort) => effort === level) ?? null;
  return { used: known(value.used), off: known(value.off) };
}

/** `language` is the one the answer is in: only its dates are written here. */
export function readEvent(name: string, raw: string, language: Words): AgentEvent | { type: "done"; done: AgentDone } | null {
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return null; }
  if (!isFields(data)) return null;
  switch (name) {
    case "status": {
      const text = words(data.text, 160);
      return text ? { type: "status", text: text.replace(/[.…]+$/, "") } : null;
    }
    case "statement": {
      const statement = readStatement(data, language);
      return statement && { type: "statement", statement };
    }
    case "table": {
      const statement = readTable(data, language);
      return statement && { type: "statement", statement };
    }
    case "facts": {
      const items = list(data.items).slice(0, MAX_FACTS).flatMap((item) => (isFields(item) ? readStatement(item, language) ?? [] : []));
      return items.length > 0 ? { type: "facts", items } : null;
    }
    case "claim": {
      const claim = readClaim(data, language);
      return claim && { type: "claim", claim };
    }
    case "follow_ups": {
      const uses = Array.isArray(data.uses_question) ? data.uses_question : [];
      const items = new Map((Array.isArray(data.items) ? data.items : []).flatMap((item: unknown, index: number): [string, number][] => {
        const text = words(item, 200);
        return text ? [[text, count(uses[index]) ?? 0]] : [];
      }));
      return { type: "follow_ups", items: [...items].slice(0, 3).map(([text, taken]) => ({ text, uses: taken })) };
    }
    case "pass": {
      const until = when(data.until);
      return typeof data.visitor === "string" && isPass(data.visitor) && until ? { type: "pass", pass: data.visitor, until } : null;
    }
    case "done": {
      const { outcome, limited } = data;
      return {
        type: "done",
        done: {
          outcome: outcome === "answered" || outcome === "declined" ? outcome : "unavailable",
          // Sealed: kept exactly as it came, or not at all.
          thread: typeof data.thread === "string" && data.thread.length <= 200_000 ? data.thread : null,
          projectId: projectId(data.project_id),
          notice: words(data.notice, 600),
          visitor: typeof data.visitor === "string" && isPass(data.visitor) ? data.visitor : null,
          visitorUntil: when(data.visitor_until),
          allowance: readAllowance(data.allowance),
          high: readHigh(data.high),
          limited: limited === "visitor" || limited === "connection" || limited === "everyone" ? limited : null,
          level: readLevel(data.level),
          kept: readKept(data.kept),
        },
      };
    }
    default: return null;
  }
}

/** Cuts a stream of text into events. Lines and characters may be split anywhere between two reads. */
export function eventReader(onEvent: (name: string, data: string) => void): (chunk: string) => void {
  let rest = "";
  let name = "";
  let data: string[] = [];
  return (chunk) => {
    rest += chunk;
    let end: number;
    while ((end = rest.search(/\r\n|\n|\r(?!$)/)) >= 0) {
      const line = rest.slice(0, end);
      rest = rest.slice(end + (rest.startsWith("\r\n", end) ? 2 : 1));
      if (line === "") {
        if (data.length > 0) onEvent(name || "message", data.join("\n"));
        name = "";
        data = [];
      } else if (line.startsWith("event:")) name = line.slice(6).trim();
      else if (line.startsWith("data:")) data.push(line.slice(5).replace(/^ /, ""));
    }
  };
}

async function refusal(response: Response): Promise<AgentError> {
  const seconds = Number(response.headers.get("retry-after"));
  const after = Number.isFinite(seconds) && seconds > 0 ? Math.min(Math.ceil(seconds), 86_400) : null;
  if (response.status === 404) return new AgentError("off");
  if (response.status === 429) {
    const body: unknown = await response.json().catch(() => null);
    const error = isFields(body) && isFields(body.error) ? body.error : null;
    return new AgentError(error?.code === "daily_limit" ? "daily" : error?.code === "busy" ? "busy" : "limited", after);
  }
  if (response.status === 400 || response.status === 413 || response.status === 422) return new AgentError("refused");
  return new AgentError("busy", after);
}

/** Ask once. It resolves with the closing event, or throws an AgentError. Aborting `signal` ends the work on both sides. */
export async function askAgent(request: AgentRequest, options: { signal: AbortSignal; onEvent: (event: AgentEvent) => void; words: Words }): Promise<AgentResult> {
  const { signal, onEvent } = options;
  const line = new AbortController();
  let slow = false;
  const giveUp = () => { slow = true; line.abort(); };
  const stop = () => line.abort();
  signal.addEventListener("abort", stop, { once: true });
  if (signal.aborted) line.abort();
  let silent = setTimeout(giveUp, SILENT_MS);
  const longest = setTimeout(giveUp, LONGEST_MS);
  let started = false;
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
  try {
    const { quote, need, mode, effort, lang, visitor, replaces, token } = request;
    // v=2 asks for the answer parts: views, tables and internet lines. facts=1 says that this page shows facts from the records
    // while the AI thinks. team=1 keeps our own questions out of the counts. An older server ignores all three.
    const response = await fetch(publicApiEndpoint(`/ask?v=2&facts=1${isTeam() ? "&team=1" : ""}`), {
      method: "POST",
      headers: { "content-type": "application/json", accept: "text/event-stream", ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({
        message: request.message,
        project_id: request.projectId,
        thread: request.thread,
        lang,
        ...(visitor ? { visitor } : {}),
        ...(replaces ? { replaces } : {}),
        ...(quote ? { quote: { text: quote.text, about: quote.about, project_id: quote.projectId } } : {}),
        ...(need ? { need } : {}),
        ...(mode === "check_claims" ? { mode } : {}),
        // Medium is what the service does when nothing is said.
        ...(effort && effort !== "medium" ? { effort } : {}),
      }),
      credentials: "omit",
      cache: "no-store",
      referrerPolicy: "no-referrer",
      signal: line.signal,
    });
    if (!response.ok) throw await refusal(response);
    if (!response.body || !response.headers.get("content-type")?.includes("text/event-stream")) throw new AgentError("busy");
    started = true;
    reader = response.body.getReader();
    const decoder = new TextDecoder();
    let done: AgentDone | null = null;
    let bytes = 0;
    let items = 0;
    let unread = false;
    const read = eventReader((name, data) => {
      if (done) return;
      const event = readEvent(name, data, options.words);
      // The end is always heard, whatever came before it.
      if (event?.type === "done") done = event.done;
      else if (event && (items += 1) <= MAX_ITEMS) onEvent(event);
      else if (KNOWN.has(name)) unread = true;
    });
    while (!done) {
      const part = await reader.read();
      clearTimeout(silent);
      if (part.done) { read(`${decoder.decode()}\n\n`); break; }
      silent = setTimeout(giveUp, SILENT_MS);
      if ((bytes += part.value.byteLength) > MAX_BYTES) break;
      read(decoder.decode(part.value, { stream: true }));
    }
    if (!done) throw new AgentError("dropped");
    return { ...(done as AgentDone), unread };
  } catch (error) {
    if (signal.aborted) throw signal.reason;
    if (error instanceof AgentError) throw error;
    throw new AgentError(slow ? "slow" : started ? "dropped" : "network");
  } finally {
    clearTimeout(silent);
    clearTimeout(longest);
    signal.removeEventListener("abort", stop);
    void reader?.cancel().catch(() => {});
    line.abort();
  }
}
