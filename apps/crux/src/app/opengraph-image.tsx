import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "The CRUX of any property, in minutes. An example grade card: A, with four of its seven checks.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * The picture a shared link shows. Everything that matters stands in the middle 600 px: WhatsApp often shows a square
 * cut from the middle, about 80 px wide. Two other versions are in docs/next/share-picture.
 *
 * Colours are literal: this is drawn outside the page, where no stylesheet reaches. They are the ones of globals.css.
 */
const GREEN = "#10B981", DARK = "#047857", FOREST = "#022C22", TINT = "#ECFDF5", INK = "#09090B", LINE = "#E4E4E7";
/** Invented, and marked "Example" on the picture. No real project's grade is ever used here. */
const CHECKS = [["Legal Safety", 0.86], ["Delivery Track", 0.78], ["Builder Reliability", 0.66], ["Price Fairness", 0.72]] as const;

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
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", backgroundColor: FOREST, backgroundImage: [light(600, 350, 640, "16,185,129", 1), light(180, 0, 460, "110,231,183", 0.12)].join(", ") }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 46, fontSize: 64, lineHeight: 1.08, fontWeight: 800, letterSpacing: "-3px", color: "#FFFFFF" }}>
          <div style={{ display: "flex" }}>The CRUX of any</div><div style={{ display: "flex" }}>property, in minutes</div>
        </div>
        <div style={{ display: "flex", marginTop: 40, width: 580, height: 420, borderRadius: 34, background: "#FFFFFF", padding: "38px 36px", gap: 36, boxShadow: "0 30px 80px rgba(0,0,0,0.45)" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
            <div style={{ display: "flex", alignItems: "center", width: 212, height: 212, borderRadius: 212, justifyContent: "center", border: `13px solid ${GREEN}`, background: TINT, fontSize: 134, fontWeight: 800, color: FOREST }}>A</div>
            <div style={{ display: "flex", fontSize: 28, fontWeight: 800, color: INK }}>CRUX Grade</div>
            <div style={{ display: "flex", padding: "7px 16px", borderRadius: 999, background: TINT, color: DARK, fontSize: 24, fontWeight: 800 }}>Example</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            {CHECKS.map(([name, share]) => (
              <div key={name} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ display: "flex", fontSize: 25, fontWeight: 500, color: INK }}>{name}</div>
                <div style={{ display: "flex", width: 260, height: 9, borderRadius: 9, background: LINE }}>
                  <div style={{ width: 260 * share, height: 9, borderRadius: 9, background: GREEN }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
