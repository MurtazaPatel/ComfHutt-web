// A stand-in for the answering service, following the same contract. No model: it repeats stored check lines.
// Words that start with # force one case: #slow #drop #limit #daily #busy #off #decline #unavailable #hostile #long #silent #last #talk #gap
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const sourceOf = (check, payload) => (check.sources.length ? check.sources : [{ name: "CRUX stored grade", as_of: payload.graded_at, url: null }])
  .map((item) => ({ name: item.name, dated: item.as_of ? `as of ${item.as_of.slice(0, 10)}` : "date not given", url: item.url }));

export async function stubAnswer({ body, payloads, response, headers }) {
  const text = String(body?.message ?? "");
  const quote = body?.quote ?? null;
  const flag = (name) => text.includes(`#${name}`);
  if ((!text.trim() && !quote?.text) || text.length > 600 || (quote?.text ?? "").length > 600) return void response.writeHead(400, headers).end("{}");
  if (flag("off")) return void response.writeHead(404, headers).end("{}");
  const refuse = (code) => void response.writeHead(429, { ...headers, "retry-after": "120" }).end(JSON.stringify({ error: { code } }));
  if (flag("daily")) return refuse("daily_limit");
  if (flag("busy")) return refuse("busy");
  if (flag("limit")) return void response.writeHead(429, { ...headers, "retry-after": "120" }).end("{}");
  response.writeHead(200, { ...headers, "content-type": "text/event-stream", "cache-control": "no-store" });
  let open = true;
  response.on("close", () => { open = false; });
  const send = (event, data) => { if (open) response.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`); };
  const done = (outcome, notice, project = null) => { send("done", { outcome, thread: `stub.${Date.now()}`, project_id: project, notice, ...(flag("last") ? { allowance: { left: 2 } } : {}) }); response.end(); };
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
    send("follow_ups", { items: ["What is not checked yet?", "What should I ask the builder?", "Which papers would help?"] });
    return done("answered", null, about[0].project.project_id);
  }
  if (!about.length || quote) {
    send("statement", { kind: "general", label: null, text: "FSI is the ratio of the total floor area a building may have to the area of its plot. A higher FSI lets a builder put up more floors on the same land.", project_id: null, sources: [] });
    send("statement", { kind: "general", label: null, text: "The limit depends on the zone, the road width and the city’s rules.", project_id: null, sources: [] });
    await wait(400);
    send("follow_ups", { items: ["What does carpet area mean?", "Tell me about Gharana", "What does CRUX check?"] });
    return done("answered", null, id ?? null);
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
  send("follow_ups", { items: ["What should I ask the builder?", "Which checks are not finished?", "Compare it with Paradise Exotica"] });
  done("answered", null, about.at(-1).project.project_id);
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
