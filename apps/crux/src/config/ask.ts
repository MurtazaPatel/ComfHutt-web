/**
 * Switches for the CRUX chat screen. Both default OFF.
 *
 * NEXT_PUBLIC_ values are inlined at build time, so changing one needs a redeploy.
 *
 * - NEXT_PUBLIC_CRUX_CHAT=1        / is the landing page, /ask is the chat, and /p/[id] opens that same chat on
 *                                  one project. Off: the present pages, unchanged, and /ask does not exist.
 * - NEXT_PUBLIC_CRUX_CHAT_TYPED=1  the box invites typed questions. No answering service exists yet,
 *                                  so until one does, a typed question is told so and pointed to the
 *                                  suggested questions. The grade never depends on this switch.
 */
export const ASK_CHAT_ENABLED = process.env.NEXT_PUBLIC_CRUX_CHAT === "1";
export const ASK_TYPED_ENABLED = process.env.NEXT_PUBLIC_CRUX_CHAT_TYPED === "1";

/** The chat's own address. */
export const CHAT_HOME = "/ask";

/** Where every "Grade a project" style link goes. Pass the address used while the chat is off. */
export function gradeHref(whenOff = "/#search"): string {
  return ASK_CHAT_ENABLED ? CHAT_HOME : whenOff;
}
