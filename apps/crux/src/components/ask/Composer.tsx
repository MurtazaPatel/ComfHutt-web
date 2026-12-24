"use client";

import { useEffect, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { ArrowUp, Square, X } from "lucide-react";
import { MAX_MESSAGE } from "@/lib/ask/intent";
import { MAX_QUOTE, type Quote } from "@/lib/ask/quote";
import { useWords } from "@/lib/ask/words";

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
  /** Words or a part of the page the next question is about. */
  quote?: Quote | null;
  onRemoveQuote?: () => void;
  /** A small control beside Send, such as how long CRUX may think. */
  extra?: ReactNode;
  /** Set while the last question is being changed instead of a new one asked. */
  onCancelEdit?: () => void;
}

const SMALL_BUTTON = "flex h-11 w-11 shrink-0 touch-manipulation items-center justify-center rounded-full text-crux-text-secondary hover:bg-crux-bg-secondary hover:text-crux-text-primary focus-visible:rounded-full";

/** The one box. Enter sends, Shift+Enter adds a line, and it grows with the text. */
export function Composer({ inputRef, value, onChange, onSend, onStop, onArrowDown, label, placeholder, quote, onRemoveQuote, onCancelEdit, extra }: ComposerProps) {
  const t = useWords();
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
      if (value.trim()) onSend();
    } else if (event.key === "Escape" && onCancelEdit) {
      onCancelEdit();
    } else if (event.key === "ArrowDown" && onArrowDown && !value.includes("\n")) {
      event.preventDefault();
      onArrowDown();
    }
  };

  const canSend = value.trim().length > 0;
  const stopping = Boolean(onStop) && !canSend;

  return (
    <form
      className="rounded-[28px] border border-crux-border bg-white p-1.5 shadow-[var(--shadow-premium-md)] transition-[border-color,box-shadow] duration-150 focus-within:border-crux-green-mid focus-within:ring-4 focus-within:ring-crux-green/15 motion-reduce:transition-none"
      onSubmit={(event) => {
        event.preventDefault();
        if (canSend) onSend();
      }}
    >
      {onCancelEdit && (
        <div className="flex items-center justify-between gap-2 pl-3.5 text-[13px] leading-5 text-crux-text-secondary">
          <p className="min-w-0">{t.box.editing}</p>
          <button type="button" onClick={onCancelEdit} aria-label={t.box.stopEditing} className={SMALL_BUTTON}><X aria-hidden size={16} /></button>
        </div>
      )}
      {quote && (
        <div role="group" aria-label={t.box.askingAbout} className="ask-in mb-1 flex items-start gap-1 rounded-[22px] bg-crux-bg-secondary py-1 pl-3.5 pr-1">
          <div className="min-w-0 flex-1 py-2">
            <p className="line-clamp-3 break-words border-l-2 border-crux-green pl-3 text-[14px] leading-5 text-crux-text-primary">{quote.text}</p>
            {quote.shortened && <p className="mt-1 pl-3.5 text-[12px] leading-4 text-crux-text-secondary">{t.box.quoteShortened({ count: MAX_QUOTE })}</p>}
          </div>
          <button type="button" onClick={onRemoveQuote} aria-label={t.box.removeQuote} title={t.common.remove} className={SMALL_BUTTON}><X aria-hidden size={16} /></button>
        </div>
      )}
      <div className="flex items-end gap-1 pl-3.5">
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
      {extra}
      <button
        type={stopping ? "button" : "submit"}
        onClick={stopping ? onStop : undefined}
        disabled={!canSend && !stopping}
        aria-label={stopping ? t.box.stop : t.box.send}
        className="flex h-11 w-11 shrink-0 touch-manipulation items-center justify-center rounded-full bg-crux-green text-crux-ink transition-[background-color,transform] duration-150 hover:bg-crux-green-bright focus-visible:rounded-full active:scale-95 disabled:bg-crux-bg-secondary disabled:text-crux-text-muted motion-reduce:transition-none"
      >
        {stopping
          ? <Square aria-hidden size={14} fill="currentColor" />
          : <ArrowUp aria-hidden size={20} strokeWidth={2.25} />}
      </button>
      </div>
    </form>
  );
}
