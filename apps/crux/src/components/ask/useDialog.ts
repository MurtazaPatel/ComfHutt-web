"use client";

import { useEffect, useRef, type MouseEvent } from "react";

/**
 * A native modal dialog. The browser keeps focus inside, makes the page behind it inert, closes it on
 * Escape and gives focus back to the button that opened it.
 */
export function useDialog(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  return {
    ref,
    onClose,
    /** A press on the dimmed page lands on the dialog element itself. */
    onClick: (event: MouseEvent<HTMLDialogElement>) => {
      if (event.target === event.currentTarget) onClose();
    },
  };
}
