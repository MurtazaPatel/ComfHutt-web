// The three levels of a longer answer, following the format contract. No model: stored check lines between invented ones.
// Every invented line begins with TEST, so a picture of it is never taken for a finding.
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const DAY = "2026-12-25T06:30:00.000Z";

export async function levelAnswer({ effort, payload, other, send, sourceOf, fast = false }) {
  const id = payload.project.project_id;
  const scored = payload.checks.filter(({ state }) => state === "scored");
  const open = payload.checks.filter(({ state }) => state !== "scored");
  const pause = () => wait(fast ? 60 : 450);
  const say = async (section, kind, text, more = {}) => { send("statement", { kind, section, format: "text", label: null, text, project_id: null, sources: [], ...more }); await pause(); };
  const record = (section, check, more = {}) => say(section, "record", check.headline, { label: check.name, project_id: id, sources: sourceOf(check, payload), ...more });
  const bullet = { format: "bullet" }, step = { format: "step" };

  await record("answer", scored[0], { label: null });
  await say("answer", "view", "TEST The date is the thing to watch here, more than the papers.");
  if (effort === "instant") return say("next", "general", "TEST Ask the builder for the filed completion date in writing.");

  send("status", { text: "Reading the seven checks" });
  await pause();
  for (const check of scored.slice(0, effort === "high" ? 5 : 3)) await record("record", check, bullet);
  if (effort === "high") {
    send("status", { text: "Reading it the way an expert does" });
    await pause();
    await say("expert", "view", "TEST The builder's own quarterly filing says how much is built. Time used and work finished should move together, and here they do not.");
    await say("expert", "view", "TEST A gap like this usually closes slowly, because finishing work takes longer than the frame of the building.");
    await say("expert", "general", "TEST An extension of the date is allowed. It is worth asking whether one has been applied for.");
  }
  await say("for_you", "view", "TEST You said a late home would mean rent and EMI together. Six months late is six months of both.", bullet);
  await say("for_you", "view", "TEST You have visited already, so the next visit can be about papers and not about the flat.", bullet);
  if (effort === "high") {
    if (other) {
      const pick = (one, name) => one.checks.find((check) => check.name === name)?.headline ?? "";
      const names = scored.slice(0, 4).map(({ name }) => name);
      send("table", { section: "compare", columns: ["Check", payload.project.name, other.project.name], rows: names.map((name) => [name, pick(payload, name), pick(other, name)]), sources: [...sourceOf(scored[0], payload)].slice(0, 2) });
      await pause();
    }
    for (const check of open.slice(0, 2)) await say("unknown", "record", check.reason ?? check.headline, { ...bullet, label: check.name, project_id: id, sources: sourceOf(check, payload) });
    await say("unknown", "general", "TEST The price other buyers paid is not on any public record CRUX reads.", bullet);
    await say("ask_builder", "general", "TEST Which completion date will my agreement carry, and what do you pay me for each month after it?", step);
    await say("ask_builder", "general", "TEST How many flats are sold, and how many of those agreements are registered?", step);
    await say("ask_builder", "general", "TEST Will you show me the bank account where buyers' money for this project is kept?", step);
    await say("papers", "general", "TEST The agreement for sale, before any payment beyond the booking amount.", step);
    await say("papers", "general", "TEST The title report by the builder's lawyer, and the date it was written.", step);
    await say("papers", "general", "TEST The approved plan with the stamp of the city, with your flat marked on it.", step);
    await say("web", "web", "TEST A news page wrote about roadworks near this area.", { ...bullet, sources: [{ type: "web", title: "TEST Roadworks near the area", url: "https://news.example.com/ahmedabad/roadworks", site: "news.example.com", seen_at: DAY }] });
    await say("web", "web", "TEST The metro's own page lists the stations that are open today.", { ...bullet, sources: [{ type: "web", title: "TEST Stations", url: "https://www.metro.example.org/stations", site: "metro.example.org", seen_at: DAY }] });
  }
  await say("next", "general", "TEST Ask for the completion date in writing before you pay anything more.", step);
  await say("next", "general", "TEST Take the agreement to your own lawyer, not one the builder suggests.", step);
}
