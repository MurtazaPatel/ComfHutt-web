"use client";

import Link from "next/link";
import { useId } from "react";
import { pendingReason, setPending, type Pending } from "@/lib/ask/pending";
import { useWords } from "@/lib/ask/words";
import { GoogleMark } from "@/components/auth/GoogleMark";
import { GOOGLE_SIGN_IN_ENABLED } from "@/config/auth";
import { withGoogle, withReturn } from "@/lib/auth/return-path";
import { useDialog } from "./useDialog";

/**
 * Shown only after someone taps Save, Compare or Checklist. It says what they will get, where it is
 * kept, and that the grade itself never needed an account.
 */
export function SignInPrompt({ pending, returnTo, onClose }: { pending: Pending | null; returnTo: string; onClose: () => void }) {
  const dialog = useDialog(pending !== null, onClose);
  const t = useWords();
  const title = useId();
  const remember = () => { if (pending) setPending(pending); };

  return (
    <dialog {...dialog} aria-labelledby={title} className="ask-prompt">
      {pending && (
        <div className="p-6 sm:p-7">
          <h2 id={title} className="t-h3 break-words text-crux-text-primary">{pendingReason(pending, t)}</h2>
          <p className="mt-3 text-[15px] leading-6 text-crux-text-secondary">{t.signIn.comeBack}</p>
          <p className="mt-3 text-[14px] leading-6 text-crux-text-secondary">{t.signIn.device}</p>
          <div className="mt-6 flex flex-col gap-2">
            {GOOGLE_SIGN_IN_ENABLED && (
              <Link prefetch={false} href={withGoogle("/signin", returnTo, "start")} onClick={remember} className="btn-crux btn-crux--outline min-h-12 gap-3 text-crux-text-primary"><GoogleMark />{t.signIn.google}</Link>
            )}
            <Link prefetch={false} href={withReturn("/signin", returnTo)} onClick={remember} className="btn-crux min-h-12">{t.common.signIn}</Link>
            <Link prefetch={false} href={withReturn("/signup", returnTo)} onClick={remember} className="btn-crux btn-crux--outline min-h-12">{t.common.createAccount}</Link>
            <button type="button" onClick={() => dialog.ref.current?.close()} className="min-h-11 rounded-full text-[14px] font-medium text-crux-text-secondary hover:text-crux-text-primary">{t.signIn.notNow}</button>
          </div>
        </div>
      )}
    </dialog>
  );
}
