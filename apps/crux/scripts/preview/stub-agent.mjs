// A stand-in for the answering service, following the same contract. No model: it repeats stored check lines.
// Words that start with # force one case: #slow #drop #limit #off #decline #unavailable #hostile #long #silent
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const sourceOf = (check, payload) => (check.sources.length ? check.sources : [{ name: "CRUX stored grade", as_of: payload.graded_at, url: null }])
  .map((item) => ({ name: item.name, dated: item.as_of ? `as of ${item.as_of.slice(0, 10)}` : "date not given", url: item.url }));

export async function stubAnswer({ body, payloads, response, headers }) {
  const text = String(body?.message ?? "");
  const quote = body?.quote ?? null;
  const flag = (name) => text.includes(`#${name}`);
  if ((!text.trim() && !quote?.text) || text.length > 600 || (quote?.text ?? "").length > 600) return void response.writeHead(400, headers).end("{}");
  if (flag("off")) return void response.writeHead(404, headers).end("{}");
  if (flag("limit")) return void response.writeHead(429, { ...headers, "retry-after": "120" }).end("{}");
  response.writeHead(200, { ...headers, "content-type": "text/event-stream", "cache-control": "no-store" });
  let open = true;
  response.on("close", () => { open = false; });
  const send = (event, data) => { if (open) response.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`); };
  const done = (outcome, notice, project = null) => { send("done", { outcome, thread: `stub.${Date.now()}`, project_id: project, notice }); response.end(); };
  if (flag("silent")) return;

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
