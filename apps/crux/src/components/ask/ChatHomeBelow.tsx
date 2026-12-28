"use client";

import type { ComponentProps, RefObject } from "react";
import { ArrowRight, ClipboardCheck } from "lucide-react";
import { HomeParts } from "@/components/home/HomeParts";
import { visitsOf } from "@/components/home/useComeBack";
import type { KeepAction } from "@/lib/ask/pending";
import type { ProjectRef } from "@/lib/ask/project-ref";
import { leadAndRest, shownPoint, type HomeStart } from "@/lib/ask/starts";
import { useWords } from "@/lib/ask/words";
import type { DataSource } from "@/lib/fg1/provider";
import type { PublicIndexRow } from "@/lib/fg1/types";
import { CHIP, chipText, type Chip } from "./chat-parts";
import { ClaimBox } from "./ClaimCheck";
import { ProjectPicker } from "./ProjectPicker";
import { Tone } from "./StartingPoints";
import type { useKept } from "./useKept";

type Kept = ReturnType<typeof useKept>;
type PartsProps = ComponentProps<typeof HomeParts>;

interface ChatHomeBelowProps {
  matches: PublicIndexRow[] | null;
  chips: Chip[];
  onChip: (chip: Chip) => Promise<void>;
  picker: RefObject<HTMLUListElement | null>;
  onPick: (row: PublicIndexRow) => void;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  indexDown: boolean;
  source: DataSource;
  typedQuestions: boolean;
  claimable: { id: string; name: string }[];
  claiming: boolean | "arrived";
  onClaim: () => void;
  onCheckClaims: (text: string, project: { id: string; name: string }) => void;
  starts: HomeStart[];
  /** A question about one project, sent from this screen. */
  onSend: (question: string, about: { id: string; name: string }) => void;
  comeBack: PartsProps["data"] | null;
  viewer: Kept["viewer"];
  accountId: Kept["accountId"];
  kept: PartsProps["kept"];
  place: PartsProps["place"];
  store: PartsProps["store"];
  onOpen: PartsProps["onOpen"];
  onKeep: (action: KeepAction, ...projects: ProjectRef[]) => void;
  onCompare: PartsProps["onCompare"];
  onSaved: PartsProps["onSaved"];
  onForget: PartsProps["onForget"];
  onFailed: PartsProps["onFailed"];
  /** Shows the first-time guide again. */
  onTour: () => void;
}

/** What stands under the box on the first screen. */
export function ChatHomeBelow({
  matches, chips, onChip, picker, onPick, inputRef, indexDown, source, typedQuestions, claimable, claiming, onClaim, onCheckClaims, starts,
  onSend, comeBack, viewer, accountId, kept, place, store, onOpen, onKeep, onCompare, onSaved, onForget, onFailed, onTour,
}: ChatHomeBelowProps) {
  const t = useWords();
  return (
    // Nothing here fades in: it is on the page when the page arrives, and a fade would hold it back.
    <div className="mx-auto min-h-[44svh] w-full shrink-0 max-w-[768px] px-4 pb-10 pt-4 sm:px-6">
      {matches === null ? (
        <div className="flex min-h-11 flex-wrap justify-center gap-2">
          {chips.map((chip, index) => (
            <button data-tour={"row" in chip && index === chips.findIndex((item) => "row" in item) ? "project" : undefined} key={"row" in chip ? chip.row.id : "area" in chip ? chip.area : chip.showcase} type="button" onClick={() => void onChip(chip)} className={CHIP}>{chipText(chip, t)}</button>
          ))}
        </div>
      ) : matches.length > 0 ? (
        <ProjectPicker rows={matches} listRef={picker} onPick={onPick} onLeave={() => inputRef.current?.focus()} />
      ) : !indexDown && (
        <p className="text-center text-[14px] leading-6 text-crux-text-secondary">{t.home.noMatch}</p>
      )}
      {typedQuestions && matches === null && !indexDown && claimable.length > 0 && (
        <div className="mx-auto mt-6 max-w-[640px]">
          {claiming ? <ClaimBox projects={claimable} onCheck={onCheckClaims} arrived={claiming === "arrived"} className="ask-in" /> : (
            <button type="button" onClick={onClaim} className="flex min-h-14 w-full touch-manipulation items-center gap-3.5 rounded-[var(--radius-panel)] border border-crux-border bg-white px-5 py-3 text-left transition-colors duration-150 hover:border-crux-green-mid hover:bg-crux-green-tint motion-reduce:transition-none">
              <ClipboardCheck aria-hidden size={20} className="shrink-0 text-crux-green-dark" />
              <span className="min-w-0 flex-1 text-[15px] leading-6 text-crux-text-primary"><strong className="font-semibold">{t.home.claimTitle}</strong> {t.home.claimBody}</span>
              <ArrowRight aria-hidden size={18} className="shrink-0 text-crux-green-dark" />
            </button>
          )}
          {!comeBack && starts.length > 0 && (
            <section aria-labelledby="home-starts" className="mt-7">
              <h2 id="home-starts" className="text-[15px] font-semibold text-crux-text-primary">{t.home.startsTitle}</h2>
              <ul className="mt-3 space-y-3">
                {starts.map((start) => ({ ...start, point: shownPoint(start, t) })).map(({ projectId, projectName, point }) => (
                  <li key={projectId}>
                    <button type="button" onClick={() => onSend(point.ask_crux, { id: projectId, name: projectName })} className="w-full touch-manipulation rounded-[var(--radius-card)] border border-crux-border bg-white p-4 text-left transition-colors duration-150 hover:border-crux-green-mid hover:bg-crux-green-tint motion-reduce:transition-none sm:p-5">
                      <Tone tone={point.tone} about={projectName} />
                      <span className="mt-2 block text-[16px] font-semibold leading-6 text-crux-text-primary">{leadAndRest(point.saw)[0]}</span>
                      <span className="mt-1.5 flex items-center gap-2 text-[14px] font-medium leading-5 text-crux-green-dark">{point.ask_crux}<ArrowRight aria-hidden size={15} className="shrink-0" /></span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
      {/* In place of the suggestions, for someone who has something to come back to. Nothing above it moves. */}
      {comeBack && matches === null && (
        <div className="mx-auto mt-8 max-w-[640px]">
          <HomeParts
            key={accountId ?? ""}
            data={comeBack}
            kept={kept}
            place={place}
            store={store}
            onOpen={onOpen}
            onAsk={typedQuestions ? (question, project, pointId) => {
              visitsOf(viewer, accountId)?.discussed(project.id, pointId);
              onSend(question, project);
            } : null}
            onChecklist={(project) => onKeep("checklist", project)}
            onCompare={onCompare}
            onSaved={onSaved}
            onForget={onForget}
            onFailed={onFailed}
          />
        </div>
      )}
      {/* Last in, so nothing above can push it down after it has been seen. */}
      {(chips.length > 0 || matches !== null || indexDown) && <div className="mt-6 space-y-2 text-center text-[13px] leading-5 text-crux-text-secondary">
        {indexDown
          ? <p>{t.home.down}</p>
          : <p>{t.home.free}</p>}
        {!indexDown && matches === null && chips.some((chip) => "row" in chip) && (
          <button type="button" onClick={onTour} className="min-h-11 touch-manipulation px-3 text-[14px] font-medium text-crux-green-dark underline-offset-4 hover:underline">{t.tour.replay}</button>
        )}
        {source === "fixture" && <p>{t.home.fixture}</p>}
      </div>}
    </div>
  );
}
