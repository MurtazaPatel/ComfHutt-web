import { levelAnswer } from "./stub-answers.mjs";

// A stand-in for the answering service, following the same contract. No model: it repeats stored check lines.
// Words that start with # force one case: #slow #drop #limit #daily #shared #everyone #busy #off #decline #unavailable #hostile #long #silent #last #talk #gap #record #old (an answer without parts) #fast
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const PER_DAY = 10;
const USES = { instant: 1, medium: 1, high: 2 };
const DAY_MS = 86_400_000, INDIA_MS = 19_800_000;
const midnight = () => new Date((Math.floor((Date.now() + INDIA_MS) / DAY_MS) + 1) * DAY_MS - INDIA_MS).toISOString();
const WHY = {
  visitor: { en: "Your free AI questions for today are used up. They come back at midnight, India time. Until then I can still answer from the record.", gu: "આજના તમારા મફત AI પ્રશ્નો વપરાઈ ગયા છે. તે રાત્રે 12 વાગ્યે ફરી મળશે. ત્યાં સુધી હું રેકોર્ડમાંથી જવાબ આપી શકું છું." },
  connection: { en: "Many AI questions came from this internet connection today, so AI answers are paused for it until midnight, India time. I can still answer from the record.", gu: "આજે આ ઇન્ટરનેટ કનેક્શન પરથી ઘણા AI પ્રશ્નો આવ્યા છે, એટલે તેના માટે AI જવાબો રાત્રે 12 વાગ્યા સુધી બંધ છે. હું હજી રેકોર્ડમાંથી જવાબ આપી શકું છું." },
  everyone: { en: "Today’s free AI answers are used up for everyone. They come back at midnight, India time. I can still answer from the record.", gu: "આજના મફત AI જવાબ બધા માટે વપરાઈ ગયા છે. તે રાત્રે 12 વાગ્યે ફરી મળશે. હું હજી રેકોર્ડમાંથી જવાબ આપી શકું છું." },
};

const sourceOf = (check, payload) => (check.sources.length ? check.sources : [{ name: "CRUX stored grade", as_of: payload.graded_at, url: null }])
  .map((item) => ({ name: item.name, dated: item.as_of ? `as of ${item.as_of.slice(0, 10)}` : "date not given", url: item.url }));

/** `keep` saves the finished answer for whoever is signed in, and says how that went. */
export async function stubAnswer({ body, payloads, response, headers, keep = null }) {
  const text = String(body?.message ?? "");
  const quote = body?.quote ?? null;
  const flag = (name) => text.includes(`#${name}`);
  if ((!text.trim() && !quote?.text) || text.length > 600 || (quote?.text ?? "").length > 600) return void response.writeHead(400, headers).end("{}");
  if (flag("off")) return void response.writeHead(404, headers).end("{}");
  const refuse = (code) => void response.writeHead(429, { ...headers, "retry-after": "120" }).end(JSON.stringify({ error: { code } }));
  if (flag("busy")) return refuse("busy");
  if (flag("limit")) return void response.writeHead(429, { ...headers, "retry-after": "120" }).end("{}");
  response.writeHead(200, { ...headers, "content-type": "text/event-stream", "cache-control": "no-store" });
  let open = true;
  response.on("close", () => { open = false; });
  const lines = [], claimed = [];
  const send = (event, data) => { if (event === "statement" || event === "table") lines.push(data); if (event === "claim") claimed.push(data); if (open) response.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`); };
  // The pass here is only a count in plain sight. The real one is sealed.
  const before = Number(/^stub-pass\.(\d+)$/.exec(body?.visitor ?? "")?.[1] ?? 0);
  const cost = USES[body?.effort] ?? 1;
  const limited = flag("daily") || before + 1 > PER_DAY ? "visitor" : flag("shared") ? "connection" : flag("everyone") ? "everyone" : null;
  const done = (outcome, notice, project = null, ai = false) => {
    const used = flag("last") ? PER_DAY - 2 : limited === "visitor" ? PER_DAY : before + (ai ? cost : 0);
    const kept = open && keep ? keep({ thread: body.thread, replaces: body.replaces ?? null, turn: {
      mode: body.mode === "check_claims" ? "check_claims" : "ask", effort: body.effort ?? "medium", lang: body.lang, question: text, quote: quote?.text ?? null,
      lines, claims: claimed, notice, projects: project ? [project] : [],
    } }) : null;
    send("done", {
      ...(kept ? { kept: kept.kept } : {}),
      outcome, thread: kept?.thread ?? `stub.${Date.now()}`, project_id: project, notice: ai && limited ? WHY[limited][body.lang === "gu" ? "gu" : "en"] : notice,
      visitor: used > 0 ? `stub-pass.${Math.min(used, PER_DAY)}` : null,
      allowance: { left: Math.max(0, PER_DAY - used), per_day: PER_DAY, uses: USES, resets_at: midnight() }, limited: ai ? limited : null,
    });
    response.end();
  };
  const follow = (items, uses) => send("follow_ups", { items, uses_question: uses.map((one) => one * cost) });
  if (flag("silent")) return;

  if (body.mode === "check_claims") return claims({ text, payload: payloads.find(({ project }) => project.project_id === body.project_id), send, done, open: () => open });
  if (flag("talk") || /^(hi|hello|namaste)\b/i.test(text)) {
    send("statement", { kind: "talk", label: null, text: "Hello. Which project are you looking at, or would you like to start with one CRUX has graded?", project_id: null, sources: [] });
    return done("answered", null, body.project_id ?? null);
  }

  const words = `${text} ${quote?.text ?? ""}`.toLowerCase();
  const named = payloads.filter(({ project }) => project.name.toLowerCase().split(" ").some((word) => word.length > 3 && words.includes(word)));
  const id = quote ? quote.project_id : body.project_id;
  const about = named.length ? named : payloads.filter(({ project }) => project.project_id === id);
  if ((flag("record") || limited) && about[0]) {
    // Written from the record by code: at once, with nothing said about working.
    for (const item of about[0].checks.filter(({ state }) => state === "scored").slice(0, 2)) send("statement", { kind: "record", label: item.name, text: item.headline, project_id: about[0].project.project_id, sources: sourceOf(item, about[0]) });
    follow(["What should I ask the builder?", "Is the builder known for delays?"], [0, 1]);
    return done("answered", null, about[0].project.project_id, Boolean(limited));
  }
  send("status", { text: quote ? "Reading what you selected" : "Reading your question" });
  await wait(flag("slow") ? 16_000 : 500);
  if (flag("decline")) return done("declined", "CRUX does not tell you whether to buy. That decision is yours.");
  if (flag("unavailable")) return done("unavailable", null);
  if (flag("hostile")) {
    send("statement", { kind: "record", label: "<b>Label</b>", text: "<img src=x onerror=alert(1)> [click](javascript:alert(1))", project_id: "13413", sources: [{ name: "Bad link", dated: "as of today", url: "javascript:alert(1)" }] });
    return done("answered", null);
  }
  if (flag("gap") && about[0]) {
    // As the real service does: a stored fact at once, then a long quiet while the rest is written.
    const [first, second] = about[0].checks.filter(({ state }) => state === "scored");
    const line = (item) => send("statement", { kind: "record", label: item.name, text: item.headline, project_id: about[0].project.project_id, sources: sourceOf(item, about[0]) });
    line(first);
    await wait(6000);
    line(second);
    await wait(3000);
    return done("answered", null, about[0].project.project_id);
  }
  const check = quote?.about?.type === "check" ? about[0]?.checks.find((item) => item.check_id === quote.about.check_id) : null;
  if (check) {
    send("statement", { kind: "record", label: check.name, text: check.reason ?? check.headline, project_id: about[0].project.project_id, sources: sourceOf(check, about[0]) });
    follow(["What is not checked yet?", "What should I ask the builder?", "Which papers would help?"], [0, 0, 1]);
    return done("answered", null, about[0].project.project_id, true);
  }
  if (!about.length || quote) {
    send("statement", { kind: "general", label: null, text: "FSI is the ratio of the total floor area a building may have to the area of its plot. A higher FSI lets a builder put up more floors on the same land.", project_id: null, sources: [] });
    send("statement", { kind: "general", label: null, text: "The limit depends on the zone, the road width and the city’s rules.", project_id: null, sources: [] });
    await wait(400);
    follow(["What does carpet area mean?", "Tell me about Gharana", "What does CRUX check?"], [1, 0, 0]);
    return done("answered", null, id ?? null, true);
  }
  if (!flag("old") && !flag("drop") && !flag("long")) {
    await levelAnswer({ effort: body.effort ?? "medium", payload: about[0], other: about[1] ?? payloads.find((one) => one !== about[0]), send, sourceOf, fast: flag("fast") });
    follow(["What should I ask the builder?", "Which checks are not finished?", "Compare it with Paradise Exotica"], [0, 0, 1]);
    return done("answered", null, about[0].project.project_id, true);
  }
  for (const payload of about.slice(0, 3)) {
    for (const item of payload.checks.filter(({ state }) => state === "scored").slice(0, flag("long") ? 7 : 3)) {
      send("status", { text: `Reading the ${item.name.toLowerCase()} check` });
      await wait(700);
      send("statement", { kind: "record", label: item.name, text: item.headline, project_id: payload.project.project_id, sources: sourceOf(item, payload) });
      if (flag("drop")) { await wait(900); return void response.destroy(); }
    }
  }
  send("statement", { kind: "general", label: null, text: "A completion date on a register is what the builder filed. The agreement you sign can carry a different one.", project_id: null, sources: [] });
  follow(["What should I ask the builder?", "Which checks are not finished?", "Compare it with Paradise Exotica"], [0, 0, 1]);
  done("answered", null, about.at(-1).project.project_id, true);
}

/** Invented comparisons: fixed lines against the stored completion date, to show each result once. */
async function claims({ text, payload, send, done }) {
  if (!payload) return done("unavailable", null);
  const { project } = payload;
  send("status", { text: "Reading the message" });
  await wait(700);
  send("status", { text: `Opening ${project.name}` });
  await wait(700);
  const claim = async (item) => { send("claim", { filed: null, source: null, as_of: null, note: null, ask_builder: null, ...item }); await wait(350); };
  const records = { source: "GujRERA public records", as_of: payload.records_checked_at.slice(0, 10) };
  await claim({ id: "1", said: "Possession by December 2026", result: "differs", filed: `RERA completion date: ${project.rera_completion_date}`, ...records, note: "The filed date can change if the builder asks for more time.", ask_builder: "Which possession date will the agreement carry, and why is it different from the RERA filing?" });
  await claim({ id: "2", said: `${project.total_units} homes in the project`, result: "matches", filed: `${project.total_units} units`, ...records });
  await claim({ id: "3", said: "No legal cases at all", result: "partly_checked", filed: "No confirmed cases in the courts searched so far", source: "Stored legal check", as_of: payload.graded_at.slice(0, 10), note: "Not searched yet: district courts, Supreme Court.", ask_builder: "Will you give a signed list of all cases on this land and this project?" });
  await claim({ id: "4", said: "Metro station in 5 minutes", result: "not_on_record", ask_builder: "Which station is it, and is it open today?" });
  await claim({ id: "5", said: "Best investment in the city", result: "cannot_check" });
  done("answered", null, project.project_id);
  void text;
}
