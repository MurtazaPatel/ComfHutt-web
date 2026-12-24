"use client";

import { createContext, useContext } from "react";
import { en, type Words } from "./en";

/** English unless something around the page says otherwise, so the other pages that use these parts stay as they are. */
export const WordsContext = createContext<Words>(en);

export const useWords = (): Words => useContext(WordsContext);

export type { Wait, Words } from "./en";
