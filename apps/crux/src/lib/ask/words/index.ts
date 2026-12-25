"use client";

import { createContext, useContext, useSyncExternalStore } from "react";
import { activeWords, subscribeLanguage } from "../language";
import type { Words } from "./en";

/** Set by the page: ChatEnglish and ChatGujarati for the chat, InEnglish for the pages that exist in English only. */
export const WordsContext = createContext<Words | null>(null);

const nothing = () => null;

export function useWords(): Words {
  const given = useContext(WordsContext);
  const active = useSyncExternalStore(subscribeLanguage, activeWords, nothing);
  const words = given ?? active;
  if (!words) throw new Error("No language around this part of the page: put it inside InEnglish, ChatEnglish or ChatGujarati.");
  return words;
}

export type { Wait, Words } from "./en";
