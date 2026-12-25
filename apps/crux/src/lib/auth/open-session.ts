import type { useClerk } from "@clerk/nextjs";

type Service = Pick<ReturnType<typeof useClerk>, "client">;
type SetActive = (options: { session: string }) => Promise<unknown>;
/** "unreachable" is not "no": without an answer nobody may be told that they have no account. */
export type SignedIn = "yes" | "no" | "unreachable";

export const pause = (ms: number) => new Promise<void>((resolve) => { setTimeout(resolve, ms); });
/** One question may take this long. A reply that never comes must not hold the page. */
const ANSWER_MS = 8_000;
/** Opening a session also waits for our own server. It is given this long, and the next page opens it by itself if needed. */
const OPEN_MS = 6_000;
const AGAIN_MS = [600, 1_500];

const late = (ms: number) => pause(ms).then(() => { throw new Error("The sign-in service did not answer in time."); });

/**
 * Asks the sign-in service itself who is signed in, not what this page remembers. A reply can be lost after the
 * service has already made the account and signed the person in, so memory alone is wrong exactly when it matters.
 */
export async function askWhoIsSignedIn(service: Service, waits: readonly number[] = AGAIN_MS): Promise<SignedIn> {
  let answer: SignedIn = "unreachable";
  for (let tries = 0; ; tries += 1) {
    try {
      const client = await Promise.race([service.client!.reload(), late(ANSWER_MS)]);
      if (client.sessions.some(({ status }) => status === "active")) return "yes";
      answer = "no";
    } catch { /* No answer this time. An earlier "no" still stands. */ }
    if (tries >= waits.length) return answer;
    await pause(waits[tries]!);
  }
}

/**
 * Makes a new session the current one. Never throws and never hangs: the service has already signed the person in, and
 * the next page asks it again. Treating a failure here as "no account" is what told people their account was not ready.
 */
export async function openSession(setActive: SetActive, session: string): Promise<void> {
  await Promise.race([setActive({ session }), late(OPEN_MS)]).catch(() => {});
}
