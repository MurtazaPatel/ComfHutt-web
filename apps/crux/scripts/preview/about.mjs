// Stands in for /api/crux/about-me in the preview and in the tests, as ABOUT_ME_API.md has it. In memory, nothing real.
import { randomUUID } from "node:crypto";

const CHOICES = {
  who_for: ["couple", "family", "parents", "rent_out", "invest"], late_hurts: ["rent_emi", "school", "family_plan", "not_much", "need_ready"],
  walk_away: ["papers", "late_builder", "hidden_costs", "quality", "area"], stage: ["looking", "visited", "chosen", "token", "agreement"], budget: ["40l", "70l", "1cr", "2cr", "more", "not_sure"],
};
const nothing = () => Object.fromEntries(Object.keys(CHOICES).map((key) => [key, null]));

/** `notesFor(token)` gives the notes an account starts with: { type, text, project, at }. */
export function createAbout(notesFor = () => []) {
  const people = new Map();
  const mine = (token) => {
    if (!people.has(token)) people.set(token, { about: nothing(), seen: false, notes: notesFor(token).map((note) => ({ id: randomUUID(), project: null, wish: null, place: null, ...note })), memory_on: true, share_ok: false });
    return people.get(token);
  };
  const no = (status, code) => ({ status, body: { error: { code, message: "TEST" } } });
  return function about({ method, path, token, body }) {
    if (!token) return no(401, "UNAUTHORIZED");
    const own = mine(token);
    const all = () => ({ status: 200, body: structuredClone(own) });
    if (method === "GET" && path === "") return all();
    if (method === "PUT" && path === "") {
      const { about: given, ...rest } = body ?? {};
      if (!given && Object.keys(rest).length === 0) return no(400, "ABOUT_BAD_REQUEST");
      for (const [key, value] of Object.entries(given ?? {})) {
        const list = value === null ? [] : [value].flat();
        if (!CHOICES[key] || list.length > (key === "walk_away" ? 2 : 1) || list.some((one) => !CHOICES[key].includes(one))) return no(400, "ABOUT_BAD_REQUEST");
      }
      for (const [key, value] of Object.entries(rest)) if (!["seen", "memory_on", "share_ok"].includes(key) || typeof value !== "boolean") return no(400, "ABOUT_BAD_REQUEST");
      for (const [key, value] of Object.entries(given ?? {})) own.about[key] = Array.isArray(value) && value.length === 0 ? null : value;
      Object.assign(own, rest);
      return all();
    }
    if (method === "DELETE" && path === "") { Object.assign(own, { about: nothing(), notes: [], share_ok: false }); return all(); }
    const id = method === "DELETE" && /^\/notes\/([^/]+)$/.exec(path)?.[1];
    if (id) { own.notes = own.notes.filter((note) => note.id !== id); return all(); }
    return no(404, "NOT_FOUND");
  };
}
