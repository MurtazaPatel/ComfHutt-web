import type { ReactNode } from "react";
import { useSyncExternalStore } from "react";

/**
 * The sign-in service for tests, with the parts that matter here kept apart: what this page holds in memory, what the
 * service itself knows, and the cookie. Another tab changes the last two and not the first.
 */
interface Client {
  sessions: { id: string; status: string; user: { id: string; createdAt: Date }; getToken: () => Promise<string> }[];
  lastActiveSessionId: string | null;
  reload: () => Promise<Client>;
}
let truth: string | null = null, memory: string | null = null, loaded = true, stamp = 1;
let snapshot: { loaded: boolean; client: Client | undefined };
const listeners = new Set<() => void>();

const client = (id: string | null): Client => ({
  sessions: id ? [{ id: `session_${id}`, status: "active", user: { id, createdAt: new Date(id.startsWith("new_") ? Date.now() : 0) }, getToken: async () => id }] : [], lastActiveSessionId: id && `session_${id}`,
  reload: async () => { memory = truth; publish(); return client(memory); },
});
function publish() {
  snapshot = { loaded, client: loaded ? client(memory) : undefined };
  // What the real one leaves on the page. Its `loaded` is set only by alreadyRunning().
  if (loaded) (globalThis as { Clerk?: object }).Clerk = { ...(globalThis as { Clerk?: object }).Clerk, client: snapshot.client };
  listeners.forEach((listener) => listener());
}
const cookie = (id: string | null) => { document.cookie = `__client_uat=${id ? (stamp += 1) : 0}; Path=/`; };
const lookAgain = () => window.dispatchEvent(new Event("focus"));

export const service = {
  reset() { truth = memory = null; loaded = true; document.cookie = "__client_uat=0; Path=/"; sessionStorage.removeItem("crux-signing-in"); Reflect.deleteProperty(globalThis, "Clerk"); publish(); },
  /** Signed in before the page opened. */
  signedIn(id: string) { truth = memory = id; cookie(id); publish(); },
  /** Another tab signed in as someone, or out. */
  elsewhere(id: string | null) { truth = id; cookie(id); lookAgain(); },
  /** What the service knows, without the cookie saying so. */
  knows(id: string | null) { truth = memory = id; publish(); },
  loading() { loaded = false; publish(); },
  arrives() { loaded = true; publish(); },
  /** Left running by an earlier page. */
  alreadyRunning() { (globalThis as { Clerk?: unknown }).Clerk = { ...(globalThis as { Clerk?: object }).Clerk, loaded: true }; },
  signOut: async () => { truth = memory = null; cookie(null); publish(); lookAgain(); },
};
publish();

const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export function useClerk() {
  return { ...useSyncExternalStore(subscribe, () => snapshot, () => snapshot), signOut: service.signOut };
}
export const useAuth = () => { throw new Error("A public page asked the sign-in service who is there."); };
export const ClerkProvider = ({ children }: { children?: ReactNode }) => <>{children}</>;
