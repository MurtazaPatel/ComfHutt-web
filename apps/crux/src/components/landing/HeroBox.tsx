"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Composer } from "@/components/ask/Composer";
import { ProjectPicker } from "@/components/ask/ProjectPicker";
import { CHAT_HOME } from "@/config/ask";
import { handOff, type Handoff } from "@/lib/ask/handoff";
import { trackPageView } from "@/lib/fg1/analytics";
import { getFg1DataProvider } from "@/lib/fg1/provider";
import type { PublicIndexRow } from "@/lib/fg1/types";

const LABEL = "Type a project, builder or area";

/**
 * The chat's own box, on the landing page. What is typed or picked here opens in the chat, and the box
 * glides on from where it stood. Nothing typed is put in the address or stored.
 */
export default function HeroBox() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [matches, setMatches] = useState<PublicIndexRow[]>([]);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLUListElement>(null);
  const lookup = useRef(0);

  useEffect(() => { trackPageView(); }, []);

  const carry = (handoff: Handoff) => handOff({ ...handoff, top: box.current?.getBoundingClientRect().top });
  const go = (handoff: Handoff) => {
    carry(handoff);
    router.push(CHAT_HOME);
  };
  /** The project list is shared with the chat, so having it early means no wait there. */
  const warm = () => void getFg1DataProvider().getIndex().catch(() => {});

  async function onType(value: string) {
    setText(value);
    const sequence = ++lookup.current;
    const query = value.trim();
    if (query.length < 2) {
      setMatches([]);
      return;
    }
    const found = await getFg1DataProvider().search(query, { limit: 4 }).catch(() => null);
    if (sequence === lookup.current) setMatches(found?.data ?? []);
  }

  return (
    <div className="mx-auto w-full max-w-[640px]" onFocus={warm} onPointerEnter={warm}>
      <div ref={box} id="search" className="relative text-left">
        <Composer
          inputRef={input}
          value={text}
          onChange={(value) => void onType(value)}
          onSend={() => { if (text.trim()) go({ text: text.trim() }); }}
          onArrowDown={matches.length ? () => picker.current?.querySelector("button")?.focus() : undefined}
          label={LABEL}
          placeholder={LABEL}
        />
        {matches.length > 0 && (
          <div className="ask-in absolute inset-x-0 top-[calc(100%+8px)] z-30 rounded-[var(--radius-panel)] shadow-[var(--shadow-premium-lg)]">
            <ProjectPicker rows={matches} listRef={picker} onPick={(row) => go({ row })} onLeave={() => input.current?.focus()} />
          </div>
        )}
        <p role="status" className="sr-only">{matches.length > 0 ? `${matches.length} matching projects.` : ""}</p>
      </div>
      <Link href={CHAT_HOME} onClick={() => carry({ text: text.trim() || undefined })} className="btn-crux mt-6 min-h-12 px-7 text-[16px]">Grade a project</Link>
    </div>
  );
}
