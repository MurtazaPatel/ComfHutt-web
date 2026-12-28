import { ImageResponse } from "next/og";
import { ASK_CHAT_ENABLED } from "@/config/ask";
import { isTrial } from "@/lib/ask/trial";
import { en } from "@/lib/ask/words/en";
import { fetchPublicGrade } from "@/lib/fg1-server";
import { gradedOn, recordsRead, scoredCount } from "@/lib/fg1/result";

export const runtime = "edge";
export const revalidate = 3600;
export const alt = "CRUX grade from stored public records";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const GREEN = "#10B981";
const FOREST = "#022C22";
const INK = "#09090B";
const MUTED = "#52525B";
const BORDER = "#E4E4E7";
const TINT = "#ECFDF5";

function clip(value: string, max: number) {
  if (value.length <= max) return value;
  const cut = value.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return `${cut.slice(0, space > max * 0.6 ? space : max).trimEnd()}…`;
}

export default async function ProjectOpengraphImage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const result = await fetchPublicGrade(id);
  const payload = "payload" in result ? result.payload : null;
  const name = payload?.project.name || "Project";
  const place = [payload?.project.area, payload?.project.district].filter(Boolean).join(", ") || "Ahmedabad";
  const scored = payload ? scoredCount(payload) : 0;
  // A picture travels without the page around it, so a trial letter is left out of it.
  const trial = ASK_CHAT_ENABLED && isTrial(id) && result.kind === "graded";
  const letter = !trial && result.kind === "graded" && payload?.display_mode === "lettered" ? payload.grade_letter : null;
  const scorecard = !trial && result.kind === "graded" && payload?.display_mode === "scorecard";
  const summary = trial ? `${en.trial.note} Open CRUX to read the records behind it.` : payload?.overall.summary || (result.kind === "suppressed"
    ? "Temporarily unavailable while the records are reviewed."
    : result.kind === "unavailable" ? "Open CRUX to try this grade again." : "Not enough checked records for a public grade yet.");
  // Both dates, named apart. A project with no grade was read but not graded.
  const checked = payload ? [result.kind === "graded" ? gradedOn(payload, en) : null, recordsRead(payload, en)].filter(Boolean).join(" · ") : null;

  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#FAFAFA", padding: "54px 64px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", fontSize: 38, fontWeight: 800, color: INK, letterSpacing: "-2px" }}>CRUX</div>
        <div style={{ display: "flex", padding: "9px 16px", borderRadius: 999, background: FOREST, color: "#ECFDF5", fontSize: 19, fontWeight: 700 }}>by ComfHutt</div>
      </div>

      <div style={{ display: "flex", flex: 1, alignItems: "center", gap: 48 }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", fontSize: 43, lineHeight: 1.14, fontWeight: 750, color: INK }}>{clip(name, 58)}</div>
          <div style={{ display: "flex", marginTop: 13, fontSize: 24, color: MUTED }}>{clip(place, 64)}</div>
          <div style={{ display: "flex", marginTop: 26, fontSize: 23, lineHeight: 1.4, color: MUTED }}>{clip(summary, 190)}</div>
          {checked && <div style={{ display: "flex", marginTop: 22, fontSize: 19, color: MUTED }}>{checked}</div>}
        </div>

        <div style={{ display: "flex", width: 260, height: 260, borderRadius: "50%", alignItems: "center", justifyContent: "center", flexDirection: "column", background: letter ? TINT : "#FFFFFF", border: `12px solid ${letter ? GREEN : BORDER}` }}>
          {letter ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              <div style={{ display: "flex", fontSize: 100, lineHeight: 1, fontWeight: 800, color: FOREST }}>{letter}</div>
              <div style={{ display: "flex", marginTop: 12, fontSize: 22, color: FOREST }}>{payload?.overall.output_level === "provisional" ? "Provisional grade" : "CRUX Grade"}</div>
            </div>
          ) : scorecard ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              <div style={{ display: "flex", fontSize: 66, fontWeight: 800, color: INK }}>{scored}/7</div>
              <div style={{ display: "flex", marginTop: 12, fontSize: 23, color: MUTED }}>checks scored</div>
              <div style={{ display: "flex", marginTop: 6, fontSize: 20, color: MUTED }}>Scorecard</div>
            </div>
          ) : (
            <div style={{ display: "flex", width: 170, textAlign: "center", fontSize: 28, lineHeight: 1.3, fontWeight: 650, color: MUTED }}>
              {trial ? "Test data" : result.kind === "not_graded" ? "Not graded yet" : "View project"}
            </div>
          )}
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: `1px solid ${BORDER}`, paddingTop: 20, fontSize: 19, color: MUTED }}>
        <div style={{ display: "flex" }}>Not a valuation · Sources on the grade page</div>
        <div style={{ display: "flex", color: FOREST }}>crux.comfhutt.com/p/{id}</div>
      </div>
    </div>,
    size,
  );
}
