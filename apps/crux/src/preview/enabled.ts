/**
 * The local preview: one link from which the founder can open and test every page.
 *
 * It needs BOTH an explicit setting and a build that is not a production build. `next build` always sets
 * NODE_ENV to "production", so no setting in a deployed app can turn it on.
 */
export function previewEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return env.CRUX_LOCAL_PREVIEW === "1" && env.NODE_ENV !== "production";
}
