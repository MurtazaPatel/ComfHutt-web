"use client";

import { Bookmark, BookmarkCheck, Columns3, ListChecks } from "lucide-react";
import { progress } from "@/lib/ask/checklist";
import type { KeptData } from "@/lib/ask/kept";
import type { KeepAction } from "@/lib/ask/pending";
import type { ProjectRef } from "@/lib/ask/project-ref";
import { cn } from "@/lib/utils";

const TOOL = "btn-crux btn-crux--outline min-h-11 active:scale-[0.98]";

/** Save, Compare and Checklist for one project. They work once signed in, and say so when tapped. */
export function ProjectTools({ project, kept, onKeep, only, className }: {
  project: ProjectRef;
  kept: KeptData;
  onKeep: (action: KeepAction, project: ProjectRef) => void;
  only?: "checklist";
  className?: string;
}) {
  const saved = kept.projects.some((item) => item.id === project.id);
  const list = kept.checklists[project.id];
  const checklist = (
    <button type="button" onClick={() => onKeep("checklist", project)} className={TOOL}>
      <ListChecks aria-hidden size={18} />{list ? `Checklist, ${progress(list.items).label}` : only ? "Keep as a checklist" : "Checklist"}
    </button>
  );
  if (only) return <div className={className}>{checklist}</div>;
  return (
    <div role="group" aria-label={`Keep ${project.name}`} className={cn("flex flex-wrap gap-3", className)}>
      <button type="button" onClick={() => onKeep("save", project)} className={cn(TOOL, saved && "bg-crux-green-tint!")}>
        {saved ? <BookmarkCheck aria-hidden size={18} /> : <Bookmark aria-hidden size={18} />}{saved ? "Saved" : "Save"}
      </button>
      <button type="button" onClick={() => onKeep("compare", project)} className={TOOL}><Columns3 aria-hidden size={18} />Compare</button>
      {checklist}
    </div>
  );
}
