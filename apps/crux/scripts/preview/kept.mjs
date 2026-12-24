// Stands in for /api/crux/kept in the preview and in the tests: the same addresses, answers and refusals, in memory.
// An "account" is whatever key the request carries. Nothing here reaches a real account.
const LIMIT = 50;
const NOTE = 500;

/** `lookup(id)` gives { name, builder, area } for a listed project, or null for a hidden or unknown one. */
export function createKept(lookup) {
  const accounts = new Map();
  let versions = 0;
  const mine = (token) => { if (!accounts.has(token)) accounts.set(token, { projects: new Map(), lists: new Map() }); return accounts.get(token); };
  const ref = (id) => { const found = lookup(id); return { id, name: found?.name ?? null, builder: found?.builder ?? null, area: found?.area ?? null, available: Boolean(found) }; };
  const project = (id, savedAt) => ({ ...ref(id), savedAt });
  const list = (id, { items, version, updatedAt }) => { const { available, ...rest } = ref(id); return { project: rest, available, items, version, updatedAt }; };
  const all = (own) => ({
    projects: [...own.projects].map(([id, savedAt]) => project(id, savedAt)).sort((a, b) => b.savedAt.localeCompare(a.savedAt)),
    checklists: Object.fromEntries([...own.lists].map(([id, value]) => [id, list(id, value)])),
  });
  const ok = (data) => ({ status: 200, body: { success: true, data } });
  const no = (status, code, more) => ({ status, body: { success: false, error: { code, message: "TEST", status, ...more } } });
  const store = (own, id, items) => { const value = { items, version: `v${versions += 1}`, updatedAt: new Date().toISOString() }; own.lists.set(id, value); return value; };

  return function kept({ method, path, query, token, body }) {
    if (!token) return no(401, "UNAUTHORIZED");
    const own = mine(token);
    if (method === "GET" && path === "") return ok(all(own));
    if (method === "POST" && path === "/sync") {
      const skipped = [];
      for (const { id, savedAt } of body?.projects ?? []) {
        if (own.projects.has(id)) continue;
        if (!lookup(id)) skipped.push({ kind: "project", id, reason: "not_published" });
        else if (own.projects.size >= LIMIT) skipped.push({ kind: "project", id, reason: "limit" });
        else own.projects.set(id, savedAt ?? new Date().toISOString());
      }
      for (const { projectId: id, items } of body?.checklists ?? []) {
        const before = own.lists.get(id);
        if (!before && !lookup(id)) { skipped.push({ kind: "checklist", id, reason: "not_published" }); continue; }
        const theirs = new Map((before?.items ?? []).map((item) => [item.key, item]));
        for (const item of items) {
          const old = theirs.get(item.key);
          if (!old) theirs.set(item.key, item);
          else {
            const done = old.done || item.done;
            const same = !item.note || old.note.includes(item.note);
            const note = same ? old.note : [old.note, item.note].filter(Boolean).join("\n");
            theirs.set(item.key, { ...old, done, note: note.length <= NOTE ? note : old.note });
            if (note.length > NOTE) theirs.set(`${item.key}~2`, { ...item, key: `${item.key}~2` });
          }
        }
        store(own, id, [...theirs.values()]);
      }
      return ok({ ...all(own), skipped });
    }
    const [, kind, id] = /^\/(projects|checklists)\/(\d{1,10})$/.exec(path) ?? [];
    if (kind === "projects" && method === "DELETE") { own.projects.delete(id); return ok({ removed: true }); }
    if (kind === "projects" && method === "PUT") {
      if (!own.projects.has(id)) {
        if (!lookup(id)) return no(404, "KEPT_PROJECT_NOT_FOUND");
        if (own.projects.size >= LIMIT) return no(409, "KEPT_LIMIT");
        own.projects.set(id, new Date().toISOString());
      }
      return ok(project(id, own.projects.get(id)));
    }
    if (kind === "checklists") {
      const now = own.lists.get(id);
      const current = now ? list(id, now) : null;
      if (method === "DELETE") {
        if (now && query?.get("version") !== now.version) return no(409, "KEPT_CONFLICT", { current });
        own.lists.delete(id);
        return ok({ removed: true });
      }
      if (method === "PUT") {
        if (now && JSON.stringify(now.items) === JSON.stringify(body?.items)) return ok(current);
        if ((body?.version ?? null) !== (now?.version ?? null)) return no(409, "KEPT_CONFLICT", { current });
        if (!now && !lookup(id)) return no(404, "KEPT_PROJECT_NOT_FOUND");
        return ok(list(id, store(own, id, body?.items ?? [])));
      }
    }
    return no(404, "NOT_FOUND");
  };
}
