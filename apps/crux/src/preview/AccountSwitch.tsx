"use client";

import { setPreviewAccount, usePreviewAccount } from "./session";

/** Switches the preview between signed out and the two invented accounts. */
export function AccountSwitch() {
  const account = usePreviewAccount();
  const now = account?.kind ?? "out";
  const options = [
    { kind: "out", label: "Signed out", set: () => setPreviewAccount(null) },
    { kind: "member", label: "Signed in", set: () => setPreviewAccount("member") },
    { kind: "new", label: "New account", set: () => setPreviewAccount("new") },
  ];
  return (
    <div role="group" aria-label="View the site as" className="flex flex-wrap gap-2">
      {options.map(({ kind, label, set }) => (
        <button key={kind} type="button" aria-pressed={now === kind} onClick={set} className="min-h-11 rounded-full border border-crux-border bg-white px-5 text-[14px] text-crux-text-primary hover:bg-crux-green-tint focus-visible:rounded-full aria-pressed:border-crux-green-mid aria-pressed:bg-crux-green-tint aria-pressed:font-medium">
          {label}
        </button>
      ))}
    </div>
  );
}
