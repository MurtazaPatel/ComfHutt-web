import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { keptServer } from "@/test/kept-server";
import type { ChecklistItem } from "./checklist";
import { joinChecklists, type KeptData } from "./kept";
import { accountStore, clearOthers, reloadStores } from "./kept-account";

const ref = (id: string) => ({ id, name: `DEMO ${id}`, builder: "DEMO", area: "DEMO" });
const item = (key: string, more: Partial<ChecklistItem> = {}): ChecklistItem => ({ key, group: "ask", label: key, text: "TEST", done: false, note: "", ...more });
const OLD = "crux-kept:v1:a", NEW = "crux-kept:v2:a";
let server: ReturnType<typeof keptServer>;
let stops: (() => void)[] = [];

/** The sign-in service as it leaves itself on the page. */
const signedInAs = (...ids: string[]) => vi.stubGlobal("Clerk", { client: { sessions: ids.map((id) => ({ status: "active", user: { id }, getToken: async () => id })) } });
/** Opens the page as this person. */
const open = (id = "a") => { const store = accountStore(id); stops.push(store.subscribe(() => {})); return store; };
/** Closes the page and opens it again: only what is stored is left. */
const reload = () => { stops.forEach((stop) => stop()); stops = []; reloadStores(); };
const account = (id = "a") => server.as(id, "GET", "/") as unknown as KeptData;
const names = (data: KeptData) => data.projects.map((project) => project.id).sort();
const until = (check: () => void) => vi.waitFor(check, { timeout: 4000, interval: 10 });
const inAccount = (store: ReturnType<typeof open>) => until(() => expect(store.place().where).toBe("account"));

beforeEach(() => {
  localStorage.clear();
  reloadStores();
  server = keptServer();
  server.install();
  signedInAs("a");
});
afterEach(() => { reload(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("what someone keeps, in their account", () => {
  it("is there on another device, and says so only after the account has answered", async () => {
    const phone = open();
    expect(phone.place().where).toBe("reading");
    expect(await phone.save([ref("1")])).toBe(true);
    expect(names(phone.get())).toEqual(["1"]);
    expect(phone.place().where).toBe("sending");
    expect(await phone.settled(3000)).toBe(true);
    await inAccount(phone);
    reload();
    localStorage.clear();
    const laptop = open();
    await until(() => expect(names(laptop.get())).toEqual(["1"]));
    expect(await laptop.remove("1")).toBe(true);
    await laptop.settled(3000);
    expect(account().projects).toEqual([]);
  });

  it("joins what this browser already had, once, and never brings back what was removed elsewhere", async () => {
    localStorage.setItem(OLD, JSON.stringify({ projects: [{ ...ref("1"), savedAt: "2026-12-01T00:00:00.000Z" }, { ...ref("9"), savedAt: "" }], checklists: { 1: { project: ref("1"), items: [item("x", { done: true, note: "TEST mine" })], updatedAt: "" } } }));
    server.as("a", "PUT", "/projects/2");
    server.as("a", "PUT", "/checklists/1", { items: [item("x", { note: "TEST theirs" }), item("y", { done: true })], version: null });
    server.hidden.add("9");
    const store = open();
    expect(names(store.get())).toEqual(["1", "9"]);
    await until(() => expect(names(store.get())).toEqual(["1", "2", "9"]));
    expect(account().checklists["1"]!.items).toEqual([item("x", { done: true, note: "TEST theirs\nTEST mine" }), item("y", { done: true })]);
    expect(store.place().refused).toBe(1); // The account did not take 9, and this device still has it.
    expect(localStorage.getItem(OLD)).toBeNull();
    server.as("a", "DELETE", "/projects/1");
    reload();
    const again = open();
    await until(() => expect(names(again.get())).toEqual(["2", "9"]));
    expect(server.calls.filter(({ path }) => path === "/sync")).toHaveLength(1);
    expect(names(account())).toEqual(["2"]);
  });

  it("keeps a change without a connection, through a reload, and sends it when the connection is back", async () => {
    const store = open();
    await inAccount(store);
    server.down = true;
    expect(await store.save([ref("1")])).toBe(true);
    await store.putChecklist(ref("1"), [item("x", { done: true })]);
    await until(() => expect(store.place()).toMatchObject({ where: "waiting", unsent: 2 }));
    expect(await store.settled(100)).toBe(false);
    reload();
    const later = open();
    expect(names(later.get())).toEqual(["1"]);
    expect(later.get().checklists["1"]!.items[0]!.done).toBe(true);
    await until(() => expect(later.place().where).toBe("waiting"));
    expect(account().projects).toEqual([]);
    server.down = false;
    window.dispatchEvent(new Event("online"));
    await inAccount(later);
    expect(names(account())).toEqual(["1"]);
    expect(account().checklists["1"]!.items[0]!.done).toBe(true);
  });

  it("works on this device while the service is missing, and never says it is in the account", async () => {
    server.missing = true;
    const store = open();
    await store.save([ref("1")]);
    await until(() => expect(store.place().where).toBe("waiting"));
    expect(names(store.get())).toEqual(["1"]);
  });

  it("keeps every tick and note when two devices changed one checklist", async () => {
    const store = open();
    await store.putChecklist(ref("1"), [item("x"), item("y")]);
    await store.settled(3000);
    const { version } = account().checklists["1"]!;
    server.as("a", "PUT", "/checklists/1", { items: [item("x", { done: true, note: "TEST laptop" }), item("y")], version });
    await store.putChecklist(ref("1"), [item("x", { note: "TEST phone" }), item("y", { done: true })]);
    await store.settled(3000);
    const joined = [item("x", { done: true, note: "TEST laptop\nTEST phone" }), item("y", { done: true })];
    expect(account().checklists["1"]!.items).toEqual(joined);
    expect(store.get().checklists["1"]!.items).toEqual(joined);
    const long = "a".repeat(400), other = "b".repeat(400);
    expect(joinChecklists([item("x", { note: long })], [item("x", { note: other })]).map(({ key, note }) => [key, note])).toEqual([["x", long], ["x~2", other]]);
  });

  it("does not delete a checklist that was changed on another device since", async () => {
    const store = open();
    await store.putChecklist(ref("1"), [item("x")]);
    await store.settled(3000);
    server.as("a", "PUT", "/checklists/1", { items: [item("x", { note: "TEST new" })], version: account().checklists["1"]!.version });
    await store.removeChecklist("1");
    await store.settled(3000);
    expect(store.get().checklists["1"]!.items[0]!.note).toBe("TEST new");
    expect(store.place().restored).toBe("DEMO 1");
  });

  it("shows a project that was hidden since without its name", async () => {
    const store = open();
    await store.save([ref("1")]);
    await store.settled(3000);
    server.hidden.add("1");
    reload();
    const again = open();
    await until(() => expect(again.get().projects[0]).toMatchObject({ id: "1", name: "", available: false }));
    expect(localStorage.getItem(NEW)).not.toContain("DEMO 1");
  });

  it("keeps two people in one browser apart, and asks for nothing with another person's key", async () => {
    const first = open("a");
    await first.save([ref("1")]);
    await first.settled(3000);
    signedInAs("b");
    const second = open("b");
    await inAccount(second);
    expect(second.get().projects).toEqual([]);
    clearOthers("b");
    expect(localStorage.getItem(NEW)).toBeNull();
    server.calls.length = 0;
    await first.save([ref("2")]); // A page that still shows the first person.
    await until(() => expect(first.place().where).toBe("waiting"));
    expect(server.calls.filter(({ token }) => token !== "b")).toEqual([]);
    expect(names(account("b"))).toEqual([]);
    clearOthers("b");
    expect(localStorage.getItem(NEW)).not.toBeNull(); // Unsent: it stays for its owner.
  });

  it("leaves nothing behind after signing out, even if an answer arrives late", async () => {
    const store = open();
    await inAccount(store);
    void store.save([ref("1")]);
    const late = store.settled(1000);
    store.forget();
    await late;
    expect(localStorage.getItem(NEW)).toBeNull();
  });

  it("still saves to the account when the browser blocks storage", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
    const store = open();
    expect(await store.save([ref("1")])).toBe(true);
    expect(names(account())).toEqual(["1"]);
    server.down = true;
    void store.save([ref("2")]);
    expect(store.place()).toMatchObject({ tabOnly: true, unsent: 1 });
  });

  it.each(["not json", "[]", '{"epoch":"e","account":{"projects":[{"id":"../x","name":"y"}],"checklists":{"1":5}},"queue":[7,{"kind":"save"}]}'])("reads damaged storage as empty: %s", (raw) => {
    localStorage.setItem(NEW, raw);
    expect(accountStore("a").get()).toEqual({ projects: [], checklists: {} });
  });
});
