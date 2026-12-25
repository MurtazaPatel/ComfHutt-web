import type { ReactNode } from "react";

/**
 * Three share pictures to choose from. Everything that matters stands in the middle 600 px, because WhatsApp shows a
 * square cut from the middle. Colours are the brand's, written out: no stylesheet reaches this picture.
 */
const GREEN = "#10B981", BRIGHT = "#34D399", MINT = "#6EE7B7", DARK = "#047857", FOREST = "#022C22", RAISED = "#06392D", TINT = "#ECFDF5", INK = "#09090B", MUTED = "#52525B", LINE = "#E4E4E7";
/** Invented. No real project's grade is ever used here. */
const CHECKS = [["Legal Safety", 0.86], ["Delivery Track", 0.78], ["Builder Reliability", 0.66], ["Price Fairness", 0.72]] as const;

const Row = ({ children, style }: { children: ReactNode; style?: object }) => <div style={{ display: "flex", alignItems: "center", ...style }}>{children}</div>;
const Example = ({ dark = false }: { dark?: boolean }) => <Row style={{ padding: "7px 16px", borderRadius: 999, background: dark ? FOREST : TINT, color: dark ? TINT : DARK, fontSize: 24, fontWeight: 800 }}>Example</Row>;
/** A soft round light. They all lie on the picture's own background: as separate shapes the drawing tool cuts them off. */
const light = (x: number, y: number, radius: number, rgb: string, strength: number) => `radial-gradient(circle ${radius}px at ${x}px ${y}px, rgba(${rgb},${strength}) 0%, rgba(${rgb},${strength * 0.45}) 45%, rgba(${rgb},0) 100%)`;
const Bars = ({ width }: { width: number }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
    {CHECKS.map(([name, share]) => (
      <div key={name} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ display: "flex", fontSize: 25, fontWeight: 500, color: INK }}>{name}</div>
        <div style={{ display: "flex", width, height: 9, borderRadius: 9, background: LINE }}><div style={{ width: width * share, height: 9, borderRadius: 9, background: GREEN }} /></div>
      </div>
    ))}
  </div>
);

/** 1. Forest night. The green light rises behind the line, and the grade card comes up from the lower edge. */
export const Night = () => (
  <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", backgroundColor: FOREST, backgroundImage: [light(600, 350, 640, "16,185,129", 1), light(180, 0, 460, "110,231,183", 0.12)].join(", ") }}>
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 46, fontSize: 64, lineHeight: 1.08, fontWeight: 800, letterSpacing: "-3px", color: "#FFFFFF" }}>
      <div style={{ display: "flex" }}>The CRUX of any</div><div style={{ display: "flex" }}>property, in minutes</div>
    </div>
    <div style={{ display: "flex", marginTop: 40, width: 580, height: 420, borderRadius: 34, background: "#FFFFFF", padding: "38px 36px", gap: 36, boxShadow: "0 30px 80px rgba(0,0,0,0.45)" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
        <Row style={{ width: 212, height: 212, borderRadius: 212, justifyContent: "center", border: `13px solid ${GREEN}`, background: TINT, fontSize: 134, fontWeight: 800, color: FOREST }}>A</Row>
        <div style={{ display: "flex", fontSize: 28, fontWeight: 800, color: INK }}>CRUX Grade</div>
        <Example />
      </div>
      <Bars width={260} />
    </div>
  </div>
);

/** 2. Daylight. The grade itself is the hero, on white, with the line under it. */
export const Day = () => (
  <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", backgroundColor: "#FFFFFF", backgroundImage: [light(600, 190, 560, "16,185,129", 0.4), light(1130, 640, 460, "110,231,183", 0.4), light(70, 620, 440, "110,231,183", 0.34)].join(", ") }}>
    <Row style={{ marginTop: 40, width: 540, height: 304, borderRadius: 40, background: "#FFFFFF", padding: "0 40px", gap: 36, border: "1px solid rgba(2,44,34,0.08)", boxShadow: "0 26px 70px rgba(2,44,34,0.20)" }}>
      <Row style={{ width: 218, height: 218, borderRadius: 48, justifyContent: "center", background: FOREST, fontSize: 158, fontWeight: 800, color: BRIGHT }}>A</Row>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 14 }}>
        <Example />
        <div style={{ display: "flex", fontSize: 38, lineHeight: 1.1, fontWeight: 800, letterSpacing: "-1px", color: INK }}>CRUX Grade</div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 25, lineHeight: 1.35, fontWeight: 500, color: MUTED }}><div style={{ display: "flex" }}>7 checks from</div><div style={{ display: "flex" }}>public records</div></div>
      </div>
    </Row>
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 42, fontSize: 63, lineHeight: 1.08, fontWeight: 800, letterSpacing: "-3px", color: INK }}>
      <div style={{ display: "flex" }}>The CRUX of any</div><div style={{ display: "flex" }}>property, in minutes</div>
    </div>
    <div style={{ display: "flex", marginTop: 14, fontSize: 25, fontWeight: 500, color: DARK }}>crux.comfhutt.com</div>
  </div>
);

/** 3. Emerald. One flat green field, and a question that has just been answered. */
export const Emerald = () => (
  <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", backgroundColor: GREEN, backgroundImage: [light(600, 40, 700, "236,253,245", 0.5)].join(", ") }}>
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 52, fontSize: 63, lineHeight: 1.08, fontWeight: 800, letterSpacing: "-3px", color: FOREST }}>
      <div style={{ display: "flex" }}>The CRUX of any</div><div style={{ display: "flex" }}>property, in minutes</div>
    </div>
    <Row style={{ marginTop: 34, width: 590, height: 84, borderRadius: 84, background: "#FFFFFF", padding: "0 12px 0 34px", justifyContent: "space-between", fontSize: 30, fontWeight: 500, color: INK }}>
      <div style={{ display: "flex" }}>What do the records say?</div>
      <Row style={{ width: 60, height: 60, borderRadius: 60, background: FOREST, justifyContent: "center" }}><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={BRIGHT} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg></Row>
    </Row>
    <Row style={{ marginTop: 20, width: 590, height: 236, borderRadius: 38, background: FOREST, padding: "0 36px", gap: 34 }}>
      <Row style={{ width: 164, height: 164, borderRadius: 38, justifyContent: "center", background: BRIGHT, fontSize: 122, fontWeight: 800, color: FOREST }}>A</Row>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 12, color: "#FFFFFF" }}>
        <Row style={{ padding: "6px 15px", borderRadius: 99, background: RAISED, color: MINT, fontSize: 24, fontWeight: 800 }}>Example</Row>
        <div style={{ display: "flex", fontSize: 38, fontWeight: 800, letterSpacing: "-1px" }}>CRUX Grade</div>
        <div style={{ display: "flex", fontSize: 25, fontWeight: 500, color: MINT }}>7 checks, sources shown</div>
      </div>
    </Row>
  </div>
);
