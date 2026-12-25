"use client";

import { formatDate } from "@/components/fg1/format";
import { useWords } from "@/lib/ask/words";
import type { GradePayload } from "@/lib/fg1/types";

/** Two short lists from the stored record: conditions printed on approved plans, and papers that could help the grade. */
export function RecordExtras({ payload }: { payload: GradePayload }) {
  const t = useWords();
  const notes = payload.buyer_notes ?? [];
  const papers = payload.helpful_papers ?? [];
  const nameOf = (id: string) => payload.checks.find((check) => check.check_id === id)?.name ?? id;
  return (
    <>
      {notes.length > 0 && (
        <section aria-labelledby="buyer-notes" className="surface-card mt-5 p-5 sm:p-7">
          <h2 id="buyer-notes" className="text-xl font-semibold">{t.card.notesTitle}</h2>
          <ul className="mt-3 divide-y divide-crux-line">
            {notes.map((note) => (
              <li key={note.id} className="py-3 text-[15px] leading-6">
                <strong className="font-semibold text-crux-text-primary">{note.label}</strong>
                <p className="mt-0.5 text-crux-text-secondary">{note.text}</p>
                <p className="mt-1 text-[13px] leading-5 text-crux-text-secondary">{note.source}{note.as_of ? `, ${/^\d{4}/.test(note.as_of) ? formatDate(note.as_of, t) : note.as_of}` : ""}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      {papers.length > 0 && (
        <section aria-labelledby="helpful-papers" className="surface-card mt-5 p-5 sm:p-7">
          <h2 id="helpful-papers" className="text-xl font-semibold">{t.card.papersTitle}</h2>
          <p className="mt-2 text-[15px] leading-6 text-crux-text-secondary">{t.card.papersLead}</p>
          <ul className="mt-3 divide-y divide-crux-line">
            {papers.map((item) => (
              <li key={item.paper} className="py-3 text-[15px] leading-6 text-crux-text-primary">{item.paper}<span className="block text-[13px] leading-5 text-crux-text-secondary">{t.card.couldHelp({ checks: t.common.list(item.helps.map(nameOf)) })}</span></li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
