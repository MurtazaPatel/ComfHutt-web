"use client";

import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { Menu, SquarePen, X } from "lucide-react";

const LINKS = [
  { href: "/methodology", label: "How CRUX grades" },
  { href: "/disclaimer", label: "Clear Limits" },
  { href: "/dispute", label: "Dispute a grade" },
  { href: "/terms", label: "Terms of Use" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/contact", label: "Contact" },
];

const ICON_BUTTON =
  "inline-flex h-11 w-11 items-center justify-center rounded-full text-crux-text-secondary transition-colors duration-150 hover:bg-crux-bg-secondary hover:text-crux-text-primary focus-visible:rounded-full motion-reduce:transition-none";

export interface ChatHeaderProps {
  /** On the home page, leave the chat in place. Elsewhere the link navigates home. */
  onHome?: () => void;
  /** Start again with an empty chat. Shown only while a chat is open. */
  showNewChat: boolean;
  onNewChat?: () => void;
  children?: ReactNode;
}

function plainClick(event: MouseEvent) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

export function ChatHeader({ onHome, showNewChat, onNewChat, children }: ChatHeaderProps) {
  const { isSignedIn } = useAuth();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const intercept = (action?: () => void) => (event: MouseEvent) => {
    if (!action || !plainClick(event)) return;
    event.preventDefault();
    action();
  };

  return (
    <header className="relative z-20 flex h-14 shrink-0 items-center justify-between gap-3 px-4 sm:px-6">
      <Link href="/" onClick={intercept(onHome)} className="flex min-h-11 items-center gap-2.5 text-crux-text-primary">
        <span className="text-[20px] font-bold tracking-[-0.03em]">CRUX</span>
        <span className="flex items-end gap-1.5 pb-0.5">
          <span className="text-[11px] text-crux-text-secondary">by</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/comfhutt-logo.svg" alt="ComfHutt" width={64} height={13} className="h-[13px] w-auto opacity-60" />
        </span>
      </Link>
      <div className="flex items-center gap-1">
        {children}
        {showNewChat && (
          <Link href="/" onClick={intercept(onNewChat)} aria-label="New chat" title="New chat" className={ICON_BUTTON}>
            <SquarePen aria-hidden size={19} />
          </Link>
        )}
        <div ref={menuRef} className="relative">
          <button
            ref={triggerRef}
            type="button"
            aria-label={open ? "Close menu" : "Menu"}
            aria-expanded={open}
            aria-controls="ask-menu"
            onClick={() => setOpen((value) => !value)}
            className={ICON_BUTTON}
          >
            {open ? <X aria-hidden size={20} /> : <Menu aria-hidden size={20} />}
          </button>
          {open && (
            <nav
              id="ask-menu"
              aria-label="Menu"
              className="ask-in absolute right-0 top-[calc(100%+4px)] w-56 rounded-[var(--radius-card)] border border-crux-border bg-white p-1.5 shadow-[var(--shadow-premium-md)]"
            >
              {[...LINKS, isSignedIn ? { href: "/dashboard", label: "Dashboard" } : { href: "/signin", label: "Sign in" }].map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="flex min-h-11 items-center rounded-[var(--radius-control)] px-3 text-[14px] text-crux-text-primary hover:bg-crux-bg-secondary"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          )}
        </div>
      </div>
    </header>
  );
}
