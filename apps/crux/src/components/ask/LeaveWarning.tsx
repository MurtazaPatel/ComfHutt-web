"use client";

import { useId } from "react";
import { useWords } from "@/lib/ask/words";
import { useDialog } from "./useDialog";

/** Signing out empties this device, so someone hears first that a change has not reached their account. */
export function LeaveWarning({ unsent, onStay, onLeave }: { unsent: number | null; onStay: () => void; onLeave: () => void }) {
  const dialog = useDialog(unsent !== null, onStay);
  const { kept: t } = useWords();
  const title = useId();
  return (
    <dialog {...dialog} aria-labelledby={title} className="ask-prompt">
      {unsent !== null && (
        <div className="p-6 sm:p-7">
          <h2 id={title} className="t-h3 break-words text-crux-text-primary">{t.leaveTitle}</h2>
          <p className="mt-3 text-[15px] leading-6 text-crux-text-secondary">{t.leaveBody({ count: unsent })}</p>
          <div className="mt-6 flex flex-col gap-2">
            <button type="button" onClick={() => dialog.ref.current?.close()} className="btn-crux min-h-12">{t.leaveStay}</button>
            <button type="button" onClick={onLeave} className="min-h-11 rounded-full text-[14px] font-medium text-crux-text-secondary hover:text-crux-text-primary focus-visible:rounded-full">{t.leaveAnyway}</button>
          </div>
        </div>
      )}
    </dialog>
  );
}
