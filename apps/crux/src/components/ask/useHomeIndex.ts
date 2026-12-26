"use client";

import { useEffect, useState } from "react";
import { indiaDay, inTurn, LAUNCH_PROJECTS } from "@/config/launch-projects";
import { readGrade } from "@/lib/ask/grades";
import type { HomeData } from "@/lib/ask/home";
import { homeStarts, type HomeStart } from "@/lib/ask/starts";
import type { DataSource, getFg1DataProvider } from "@/lib/fg1/provider";
import type { PublicIndexRow } from "@/lib/fg1/types";
import { homeChips, projectChips, type Chip } from "./chat-parts";

interface HomeIndexInput {
  provider: ReturnType<typeof getFg1DataProvider>;
  home: HomeData | null;
  atHome: boolean;
  typedQuestions: boolean;
  /** How many turns the chat has, so the names are read again after each one. */
  turnCount: number;
}

/** What the index gives the chat: ways in on the first screen, what the box matches, and the names of projects. */
export function useHomeIndex({ provider, home, atHome, typedQuestions, turnCount }: HomeIndexInput) {
  const [matches, setMatches] = useState<PublicIndexRow[] | null>(null);
  const [chips, setChips] = useState<Chip[]>(() => (home ? projectChips(home.projects.map(({ id, name, label }) => ({ label, row: { id, n: name } })), home.day) : []));
  const [source, setSource] = useState<DataSource>("api");
  const [indexDown, setIndexDown] = useState(false);
  const [starts, setStarts] = useState<HomeStart[]>(home?.starts ?? []);
  const [listed, setListed] = useState<PublicIndexRow[]>([]);

  useEffect(() => {
    if (!atHome) return;
    let cancelled = false;
    provider.getIndex().then((index) => {
      if (cancelled) return;
      setSource(index.source);
      setIndexDown(index.data.rows.length === 0);
      const day = home?.day ?? indiaDay();
      setChips(homeChips(index.data.rows, day));
      // Already in the page, so they are not read a second time.
      if (!typedQuestions || home?.starts.length) return;
      // Real places to start, from the graded launch projects. One that cannot be read is simply not suggested.
      const graded = LAUNCH_PROJECTS.filter(({ id }) => index.data.rows.some((row) => row.id === id && row.m !== "not_graded"));
      void Promise.allSettled(inTurn(graded, day).map(({ id }) => readGrade(id))).then((grades) => {
        if (!cancelled) setStarts(homeStarts(grades.flatMap((grade) => (grade.status === "fulfilled" && !grade.value.offline ? [grade.value.payload] : []))));
      });
    }).catch(() => {
      if (!cancelled) setIndexDown(true);
    });
    return () => { cancelled = true; };
  }, [atHome, home, provider, typedQuestions]);

  // Names for projects an answer mentions, and for the menu that changes the project.
  useEffect(() => {
    let cancelled = false;
    provider.getIndex().then((index) => { if (!cancelled) setListed(index.data.rows); }).catch(() => {});
    return () => { cancelled = true; };
  }, [provider, turnCount]);

  return { matches, setMatches, chips, source, setSource, indexDown, setIndexDown, starts, listed };
}
