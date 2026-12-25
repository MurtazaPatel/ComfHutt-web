// Stands in for /api/crux/chats in the preview and in the tests: the same addresses, answers and refusals, in memory.
// An "account" is whatever key the request carries. Nothing here reaches a real account.
const randomUUID = () => globalThis.crypto.randomUUID();
const PAGE = 30, MAX = 200, LONG = 100;
const isId = (value) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value ?? "");

/** `lookup(id)` gives { name, gradeId, gradedAt } for a listed project, or null for a hidden or unknown one. */
export function createChats(lookup) {
  const accounts = new Map();
  const mine = (token) => { if (!accounts.has(token)) accounts.set(token, { saving: true, chats: new Map() }); return accounts.get(token); };
  const ref = (id) => { const found = lookup(id); return { id, name: found?.name ?? null, available: Boolean(found) }; };
  const titleOf = (chat) => chat.title ?? chat.turns.find((turn) => turn.mode === "ask")?.question.slice(0, 80) ?? null;
  const head = (chat) => ({ id: chat.id, title: titleOf(chat), projects: [...new Set(chat.turns.flatMap((turn) => turn.projects.map(({ id }) => id)))].map(ref), createdAt: chat.createdAt, updatedAt: chat.updatedAt });
  const ok = (body) => ({ status: 200, body });
  const no = (status, code) => ({ status, body: { success: false, error: { code, message: "TEST", status } } });
  const shown = (turn) => {
    const withheld = [...turn.projects.map(({ id }) => id), ...turn.lines.map((line) => line.project_id)].some((id) => id && !lookup(id));
    return {
      ...turn, ...(withheld ? { quote: null, lines: [], claims: [], notice: null } : {}), withheld,
      projects: turn.projects.map(({ id, gradeId, gradedAt }) => { const now = lookup(id); return { ...ref(id), gradedAt: now ? gradedAt : null, updatedSince: now?.gradeId ? now.gradeId !== gradeId : null }; }),
    };
  };

  function chats({ method, path, query, token, body }) {
    if (!token) return no(401, "UNAUTHORIZED");
    const own = mine(token);
    if (path === "" && method === "GET") {
      const sorted = [...own.chats.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      const from = Number(query.get("cursor") ?? 0);
      return ok({ chats: sorted.slice(from, from + PAGE).map(head), next: sorted.length > from + PAGE ? String(from + PAGE) : null, total: sorted.length, max: MAX, saving: own.saving });
    }
    if (path === "" && method === "DELETE") { own.chats.clear(); return ok({ removed: true }); }
    if (path === "/settings") {
      if (method === "PUT") own.saving = body.saving;
      return ok({ saving: own.saving });
    }
    if (path === "/ready" && method === "POST") {
      const { id, project_id: about, key, lang, thread, chat_id: chatId, ...rest } = body;
      if (Object.keys(rest).length > 0 || !isId(id)) return no(400, "CHAT_BAD_REQUEST");
      if (!lookup(about)) return no(404, "CHAT_PROJECT_NOT_FOUND");
      if (chatId && !own.chats.has(chatId)) return no(404, "CHAT_NOT_FOUND");
      const turn = { id, mode: "ready", lang, question: "", ready: { key, project_id: about, grade_id: lookup(about).gradeId }, projects: [about] };
      return ok({ ...chats.after({ token, thread: thread ?? (chatId ? `stub.${chatId}.0` : null), turn }), project_id: about });
    }
    const [, id, go] = /^\/([\w-]+)(\/continue)?$/.exec(path) ?? [];
    const chat = own.chats.get(id);
    if (!chat) return no(404, "CHAT_NOT_FOUND");
    if (go) return ok({ thread: `stub.${chat.id}.${Date.now()}`, project_id: chat.turns.at(-1)?.projects.at(-1)?.id ?? null });
    if (method === "GET") return ok({ ...head(chat), turns: chat.turns.map(shown) });
    if (method === "PATCH") { chat.title = body.title; return ok(head(chat)); }
    own.chats.delete(id);
    return ok({ removed: true });
  }

  /** What the answering service does after a finished answer. Gives what `done.kept` says. */
  chats.keep = ({ token, chat: chatId, replaces = null, turn }) => {
    if (!token) return { saved: false, reason: "signed_out" };
    const own = mine(token);
    if (!own.saving) return { saved: false, reason: "off" };
    let chat = own.chats.get(chatId);
    if (!chat && own.chats.size >= MAX) return { saved: false, reason: "full" };
    const at = turn.at ?? new Date().toISOString();
    if (!chat) {
      chat = { id: isId(chatId) ? chatId : randomUUID(), title: null, createdAt: at, updatedAt: at, turns: [] };
      own.chats.set(chat.id, chat);
    }
    if (turn.id && chat.turns.some(({ id }) => id === turn.id)) return { saved: true, chat_id: chat.id, turn_id: turn.id };
    const index = replaces ? chat.turns.findIndex(({ id }) => id === replaces) : -1;
    if (index >= 0) chat.turns.length = index;
    if (chat.turns.length >= LONG) return { saved: false, reason: "long" };
    const kept = { lang: "en", quote: null, claims: [], lines: [], notice: null, projects: [], ...turn, id: turn.id ?? randomUUID(), at };
    kept.projects = kept.projects.map((id) => ({ id, gradeId: lookup(id)?.gradeId ?? null, gradedAt: lookup(id)?.gradedAt ?? null }));
    chat.turns.push(kept);
    chat.updatedAt = at;
    return { saved: true, chat_id: chat.id, turn_id: kept.id };
  };
  /** The same, with the conversation it belongs to. A new one gets its chat here. */
  chats.after = ({ token, thread, replaces, turn }) => {
    const chat = /^stub\.([0-9a-f-]{36})\./.exec(thread ?? "")?.[1] ?? randomUUID();
    const kept = chats.keep({ token, chat, replaces, turn });
    return { kept, thread: `stub.${chat}.${Date.now()}` };
  };
  return chats;
}
