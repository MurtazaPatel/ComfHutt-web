import { CHECK_NAMES, parseEventRows } from "./model.mjs";

export const PREVIEW_TITLE = "CRUX · Event Pre-grade (not an official grade)";
const CAVEAT = "Based on 6 of 7 checks. Land was not assessed because we couldn’t verify enough current evidence. Land is excluded from this result. This is not an official CRUX Grade, and the result may change after the Land review.";
const escape = (value) => String(value).replace(/[&<>"']/g, (s) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[s]));
const formattedScore = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 1 });
const css = `
  :root{color-scheme:light;--ink:#141e2b;--muted:#4f5c6b;--navy:#111d30;--wash:#f3f6f9;--border:#dce3ea;--orange:#9a441a;--cream:#fff5e9;--accent:#d3e8fa}
  *{box-sizing:border-box}body{margin:0;background:var(--wash);color:var(--ink);font:16px/1.55 system-ui,-apple-system,BlinkMacSystemFont,sans-serif}
  .shell{width:min(100% - 48px,1120px);margin-inline:auto}
  header{background:var(--navy);color:white;padding:22px 0 45px}
  .mast{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:52px;border-bottom:1px solid #354054;padding-bottom:20px}
  .wordmark{font-weight:850;letter-spacing:.16em}.day{color:#dce6f0;font-size:.84rem}
  .private{color:#bddef7;font-size:.78rem;font-weight:750;letter-spacing:.12em;text-transform:uppercase}
  h1{font-size:clamp(2.65rem,8vw,5.4rem);line-height:.99;letter-spacing:-.065em;margin:8px 0 17px}
  .strap{font-size:clamp(.98rem,2vw,1.22rem);font-weight:650;color:#dce6f0;margin:0}
  main{padding:30px 0 46px}.notice{display:flex;gap:10px;align-items:flex-start;padding:14px 16px;margin:0 0 24px;background:var(--cream);color:#653213;border:1px solid #f1cda9;border-radius:12px;font-weight:650;font-size:.92rem}
  .notice svg{width:17px;flex:none;margin-top:3px}.grid{display:grid;grid-template-columns:minmax(0,1.9fr) minmax(245px,1fr);gap:20px;align-items:start}
  .card{padding:25px;border:1px solid var(--border);background:white;border-radius:16px;min-width:0}
  .card + .card{margin-top:14px}.kicker{margin:0 0 7px;color:var(--muted);text-transform:uppercase;letter-spacing:.08em;font-weight:800;font-size:.75rem}
  h2{font-size:1.6rem;line-height:1.18;letter-spacing:-.027em;margin:0 0 10px;overflow-wrap:anywhere}h3{font-size:1rem;margin:0 0 12px}
  p{margin:0 0 10px}.secondary{color:var(--muted)}.small{font-size:.84rem}.reg{overflow-wrap:anywhere}
  .empty{min-height:240px;display:grid;align-content:center}.empty p:last-child,.small:last-child{margin:0}
  .badges{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:13px}
  .badge{display:inline-block;font-size:.75rem;font-weight:760;background:var(--accent);color:#183b59;border-radius:99px;padding:3px 9px}
  .badge.caution{background:var(--cream);color:#723614}.result{display:flex;gap:20px;justify-content:space-between;padding:7px 0 14px}
  .result-group{border-bottom:1px solid var(--border);margin-bottom:16px;padding-bottom:16px}
  .result-caveat{margin:0;border-left:3px solid #c97c47;padding:9px 12px;background:var(--cream);color:#663315;border-radius:0 7px 7px 0}
  .letter{font-size:3.5rem;line-height:1;font-weight:850;letter-spacing:-.06em}.right{text-align:right}
  ol,ul{list-style:none;padding:0;margin:0}.checks li{display:flex;justify-content:space-between;align-items:flex-start;padding:9px 0;gap:12px;border-bottom:1px solid #edf0f3}
  .checks li:last-child{border:0;color:var(--orange)}.checks li span:last-child{flex:none;text-align:right}
  .side p{font-size:.88rem;color:var(--muted);margin:12px 0 0}.details{margin-top:15px}
  footer{font-size:.82rem;color:var(--muted);border-top:1px solid var(--border);padding:18px 0 34px}
  @media(max-width:720px){.shell{width:calc(100% - 30px)}.grid{grid-template-columns:minmax(0,1fr)}.mast{margin-bottom:35px}header{padding:15px 0 30px}main{padding-top:18px}.card{padding:20px}.empty{min-height:180px}}
  @media(max-width:360px){.shell{width:calc(100% - 24px)}.card{padding:15px}.day{font-size:.72rem}.result{gap:9px}.letter{font-size:2.9rem}}
`;

function renderRow(row) {
  const project = row.project;
  const ready = row.status === "assessed";
  return `<article class="card">
    <div class="badges"><span class="badge">Event Pre-grade</span><span class="badge caution">Not an official CRUX Grade</span></div>
    <h2>${escape(project.name)}</h2><p class="small secondary reg">${escape(project.registration)}</p>
    ${ready ? `<section class="result-group" aria-label="Event Pre-grade only" aria-describedby="event-disclaimer-${escape(project.entity_id)}">
        <div class="result"><div><p class="kicker">Event Pre-grade letter</p><span class="letter" data-event-letter>${escape(row.event_band)}</span></div>
        <div class="right"><p class="kicker">Event-only score</p><strong>${formattedScore.format(row.event_score)} / 100</strong></div></div>
        <p class="small result-caveat" id="event-disclaimer-${escape(project.entity_id)}" data-event-disclaimer>${CAVEAT}</p>
      </section>` : '<h3>Event Pre-grade unavailable</h3><p class="secondary">No event letter or score is available for this project.</p>'}
    ${ready ? `<ul class="checks" aria-label="Event checks">${row.checks.map(c => `<li><span>${escape(c.label)}</span><span>${c.status === "scored" ? formattedScore.format(c.score) + " / 100" : "Not assessed"}</span></li>`).join("")}</ul>` : ""}
    <div class="details"><p class="small"><strong>Legal scope:</strong> ${escape(row.legal_scope)}</p>${row.methodology_note === CAVEAT ? "" : `<p class="small secondary">${escape(row.methodology_note)}</p>`}</div>
  </article>`;
}

export function renderEventPreview(raw = null) {
  let rows = [];
  try { rows = parseEventRows(raw); } catch { /* fail closed without disclosing file details */ }
  const globalNotice = rows.some((row) => row.status === "assessed")
    ? "Land is not assessed. This is not an official CRUX Grade." : CAVEAT;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow, noarchive, nosnippet"><title>${PREVIEW_TITLE}</title><link rel="icon" href="data:,"><style>${css}</style></head>
  <body><header><div class="shell"><div class="mast"><span class="wordmark">CRUX</span><time class="day" datetime="2026-12-10">10 December 2026 · IST</time></div>
  <div class="private">Local event preview</div><h1>Event Pre-grade</h1><p class="strap">Event Pre-grade · 6 of 7 checks · Land not assessed</p></div></header>
  <main class="shell"><div class="notice"><svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="10" cy="10" r="8"/><path d="M10 6v5m0 2.2v1"/></svg><span>${globalNotice}</span></div>
  <div class="grid"><section aria-label="Event Pre-grade results">${rows.length ? rows.map(renderRow).join("") : `<article class="card empty">
    <p class="kicker">No result loaded</p><h2>Event Pre-grade unavailable</h2><p class="secondary">No verified event result is loaded yet. No projects, letters or scores are shown.</p></article>`}</section>
  <aside class="card side"><h3>Checks in this event preview</h3><ul class="checks">${Object.entries(CHECK_NAMES).map(([code, name]) => `<li><span>${name}</span><span>${code === "Z" ? "Not assessed" : "Included"}</span></li>`).join("")}</ul>
  <p>This describes the event method, not the availability of a result for any particular project.</p></aside></div>
  </main><footer class="shell">Local demo · 10 December 2026 (IST) only · Does not count toward the official 1,500-letter target.</footer></body></html>`;
}
