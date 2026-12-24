import type { Words } from "./words/en";

/**
 * The language the chat is in.
 *
 * A page arrives with its own words already in it (ChatEnglish, ChatGujarati), chosen by the server from the cookie below
 * or from the browser's languages. The other language is downloaded only when someone switches, and from then on this
 * page's life follows that choice.
 */
export const LANGUAGES = [{ tag: "en", name: "English" }, { tag: "gu", name: "ગુજરાતી" }] as const;
/** Under an answer to a question typed in Gujarati while the screen is English, so it is written in Gujarati. */
export const GUJARATI_OFFER = { text: "CRUX આખું ગુજરાતીમાં પણ છે.", action: "ગુજરાતીમાં જુઓ" } as const;
export type LanguageTag = (typeof LANGUAGES)[number]["tag"];
export const isLanguage = (value: unknown): value is LanguageTag => LANGUAGES.some(({ tag }) => tag === value);
export const tagOf = (words: Words): LanguageTag => (isLanguage(words.language.tag) ? words.language.tag : "en");

/** Read by next.config.ts to choose the page. It holds the two letters of a language and nothing else. */
export const LANGUAGE_COOKIE = "crux-lang";
const YEAR_S = 31_536_000;

const LOAD: Record<LanguageTag, () => Promise<Words>> = {
  en: () => import("./words/en").then(({ en }) => en),
  gu: () => import("./words/gu").then(({ gu }) => gu),
};
const ready = new Map<LanguageTag, Words>();
let active: Words | null = null;
const listeners = new Set<() => void>();

export const activeWords = (): Words | null => active;
export const activeTag = (): LanguageTag => (active ? tagOf(active) : "en");
export function subscribeLanguage(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** The words a page came with. They count unless someone has already chosen on this page. */
export function startLanguage(words: Words): void {
  ready.set(tagOf(words), words);
  active ??= words;
}

export async function loadWords(tag: LanguageTag): Promise<Words> {
  const words = ready.get(tag) ?? await LOAD[tag]();
  ready.set(tag, words);
  return words;
}

/** `before` brings whatever the new language still needs, so everything on screen changes in one moment. */
export async function switchLanguage(tag: LanguageTag, before: (tag: LanguageTag) => Promise<unknown>): Promise<void> {
  const [words] = await Promise.all([loadWords(tag), before(tag)]);
  active = words;
  try {
    document.cookie = `${LANGUAGE_COOKIE}=${tag}; Path=/; Max-Age=${YEAR_S}; SameSite=Lax${window.location.protocol === "https:" ? "; Secure" : ""}`;
  } catch {
    // Cookies can be blocked. The choice then lasts until the page is reloaded.
  }
  listeners.forEach((listener) => listener());
}

/** For tests: as a fresh page. */
export function forgetLanguage(words: Words | null = null): void {
  active = words;
  if (words) ready.set(tagOf(words), words);
}

const GUJARATI = /[\u0A80-\u0AFF]/;
export const isGujarati = (text: string): boolean => GUJARATI.test(text);
