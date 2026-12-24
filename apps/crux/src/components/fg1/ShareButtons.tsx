"use client";

import { Copy, MessageCircle, Share2 } from "lucide-react";
import { useState } from "react";
import { useWords } from "@/lib/ask/words";

export type ShareChannel = "whatsapp" | "native" | "copy";

export interface ShareButtonsProps {
  projectId: string;
  projectName?: string;
  /** Public site origin, for example https://crux.example. Defaults to the current origin. */
  publicOrigin?: string;
  shareText?: string;
  onShare?: (channel: ShareChannel, projectId: string) => void;
  className?: string;
}

async function copyToClipboard(value: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Continue to the selection-based browser fallback.
    }
  }

  if (typeof document.execCommand !== "function") return false;
  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.setAttribute("readonly", "");
  textarea.className = "fixed left-0 top-0 opacity-0";
  document.body.appendChild(textarea);
  textarea.select();
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  } finally {
    textarea.remove();
  }
  return copied;
}

export function ShareButtons({
  projectId,
  projectName,
  publicOrigin,
  shareText,
  onShare,
  className = "",
}: ShareButtonsProps) {
  const t = useWords().share;
  const [status, setStatus] = useState("");
  const origin = publicOrigin ?? process.env.NEXT_PUBLIC_SITE_URL ?? "https://crux.comfhutt.com";
  const url = new URL(`/p/${encodeURIComponent(projectId)}`, origin).toString();

  const text = shareText ?? t.textFor({ project: projectName ?? t.thisProject });

  const copyLink = async () => {
    const copied = await copyToClipboard(url);
    if (copied) {
      setStatus(t.copied);
      onShare?.("copy", projectId);
    } else {
      setStatus(t.copyFailed({ url }));
    }
    return copied;
  };

  const shareNatively = async () => {
    if (typeof navigator.share !== "function") {
      await copyLink();
      return;
    }
    try {
      await navigator.share({ title: t.title, text, url });
      setStatus(t.shared);
      onShare?.("native", projectId);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        setStatus(t.cancelled);
        return;
      }
      await copyLink();
    }
  };

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`;

  return (
    <div className={className}>
      <div className="flex flex-wrap gap-3" aria-label={t.label}>
        <a
          className="btn-crux btn-crux--outline min-h-11"
          href={whatsappHref}
          target="_blank"
          rel="noreferrer"
          onClick={() => onShare?.("whatsapp", projectId)}
        >
          <MessageCircle className="h-5 w-5" aria-hidden="true" /> {t.whatsapp}
        </a>
        <button type="button" className="btn-crux btn-crux--outline min-h-11" onClick={shareNatively}>
          <Share2 className="h-5 w-5" aria-hidden="true" /> {t.share}
        </button>
        <button type="button" className="btn-crux btn-crux--outline min-h-11" onClick={copyLink}>
          <Copy className="h-5 w-5" aria-hidden="true" /> {t.copy}
        </button>
      </div>
      <p className="mt-3 break-words text-sm leading-6 text-crux-text-secondary" role="status" aria-live="polite">
        {status}
      </p>
    </div>
  );
}

export default ShareButtons;
