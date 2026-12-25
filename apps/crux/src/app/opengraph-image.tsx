import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "The CRUX of any property, in minutes. An example grade card with the letter A.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * The picture a shared link shows, chosen by the founder on 25 December 2026. Everything that matters stands in the
 * middle 600 px, because WhatsApp often shows a small square cut from the middle.
 *
 * Colours are literal: this is drawn outside the page, where no stylesheet reaches. They are the ones of globals.css.
 */
const BRIGHT = "#34D399", DARK = "#047857", FOREST = "#022C22", TINT = "#ECFDF5", INK = "#09090B", MUTED = "#52525B";

/** A soft round light. They lie on the picture's own background: as separate shapes the drawing tool cuts them off. */
const light = (x: number, y: number, radius: number, rgb: string, strength: number) =>
  `radial-gradient(circle ${radius}px at ${x}px ${y}px, rgba(${rgb},${strength}) 0%, rgba(${rgb},${strength * 0.45}) 45%, rgba(${rgb},0) 100%)`;

/** The site's own typeface (SIL Open Font License), kept beside the code so that drawing needs no other server. */
const FILES = [
  [500, new URL("../assets/og/Inter-500.ttf", import.meta.url)],
  [800, new URL("../assets/og/Inter-800.ttf", import.meta.url)],
] as const;

export default async function OpengraphImage() {
  const fonts = await Promise.all(FILES.map(async ([weight, file]) => ({ name: "Inter", weight, data: await (await fetch(file)).arrayBuffer() })));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", backgroundColor: "#FFFFFF", backgroundImage: [light(600, 190, 560, "16,185,129", 0.4), light(1130, 640, 460, "110,231,183", 0.4), light(70, 620, 440, "110,231,183", 0.34)].join(", ") }}>
        {/* The letter is invented and marked "Example". No real project's grade is ever used here. */}
        <div style={{ display: "flex", alignItems: "center", marginTop: 40, width: 540, height: 304, borderRadius: 40, background: "#FFFFFF", padding: "0 40px", gap: 36, border: "1px solid rgba(2,44,34,0.08)", boxShadow: "0 26px 70px rgba(2,44,34,0.20)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 218, height: 218, borderRadius: 48, background: FOREST, fontSize: 158, fontWeight: 800, color: BRIGHT }}>A</div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 14 }}>
            <div style={{ display: "flex", padding: "7px 16px", borderRadius: 999, background: TINT, color: DARK, fontSize: 24, fontWeight: 800 }}>Example</div>
            <div style={{ display: "flex", flexDirection: "column", fontSize: 38, lineHeight: 1.1, fontWeight: 800, letterSpacing: "-1px", color: INK }}>
              <div style={{ display: "flex" }}>CRUX</div><div style={{ display: "flex" }}>Grade</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", fontSize: 25, lineHeight: 1.35, fontWeight: 500, color: MUTED }}>
              <div style={{ display: "flex" }}>7 checks from</div><div style={{ display: "flex" }}>public records</div>
            </div>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 42, fontSize: 63, lineHeight: 1.08, fontWeight: 800, letterSpacing: "-3px", color: INK }}>
          <div style={{ display: "flex" }}>The CRUX of any</div><div style={{ display: "flex" }}>property, in minutes</div>
        </div>
        <div style={{ display: "flex", marginTop: 14, fontSize: 25, fontWeight: 500, color: DARK }}>crux.comfhutt.com</div>
      </div>
    ),
    { ...size, fonts },
  );
}
