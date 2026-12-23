"use client";

import { useEffect, type KeyboardEvent, type RefObject } from "react";
import { ArrowUp, Square } from "lucide-react";
import { MAX_MESSAGE } from "@/lib/ask/intent";

/** Tallest the box grows before it scrolls inside itself. */
const MAX_HEIGHT_PX = 168;

export interface ComposerProps {
  inputRef: RefObject<HTMLTextAreaElement | null>;
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  /** Shown instead of send while a lookup is running and the box is empty. */
  onStop?: () => void;
  onArrowDown?: () => void;
  label: string;
  placeholder: string;
}

/** The one box. Enter sends, Shift+Enter adds a line, and it grows with the text. */
export function Composer({ inputRef, value, onChange, onSend, onStop, onArrowDown, label, placeholder }: ComposerProps) {
  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = "auto";
    if (value) input.style.height = `${Math.min(input.scrollHeight, MAX_HEIGHT_PX)}px`;
  }, [inputRef, value]);

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // While an IME is composing, Enter commits the candidate and must not send.
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      onSend();
    } else if (event.key === "ArrowDown" && onArrowDown && !value.includes("\n")) {
      event.preventDefault();
      onArrowDown();
    }
  };

  const canSend = value.trim().length > 0;
  const stopping = Boolean(onStop) && !canSend;

  return (
    <form
      className="flex items-end gap-1 rounded-[28px] border border-crux-border bg-white p-1.5 pl-5 shadow-[var(--shadow-premium-md)] transition-[border-color,box-shadow] duration-150 focus-within:border-crux-green-mid focus-within:ring-4 focus-within:ring-crux-green/15 motion-reduce:transition-none"
      onSubmit={(event) => {
        event.preventDefault();
        onSend();
      }}
    >
      <textarea
        ref={inputRef}
        rows={1}
        name="message"
        value={value}
        maxLength={MAX_MESSAGE}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        aria-label={label}
        autoComplete="off"
        enterKeyHint="send"
        className="min-h-11 min-w-0 flex-1 resize-none bg-transparent py-2.5 text-[16px] leading-6 text-crux-text-primary outline-none placeholder:text-crux-text-muted"
      />
      <button
        type={stopping ? "button" : "submit"}
        onClick={stopping ? onStop : undefined}
        disabled={!canSend && !stopping}
        aria-label={stopping ? "Stop" : "Send"}
        className="flex h-11 w-11 shrink-0 touch-manipulation items-center justify-center rounded-full bg-crux-green text-crux-ink transition-[background-color,transform] duration-150 hover:bg-crux-green-bright focus-visible:rounded-full active:scale-95 disabled:bg-crux-bg-secondary disabled:text-crux-text-muted motion-reduce:transition-none"
      >
        {stopping
          ? <Square aria-hidden size={14} fill="currentColor" />
          : <ArrowUp aria-hidden size={20} strokeWidth={2.25} />}
      </button>
    </form>
  );
}
