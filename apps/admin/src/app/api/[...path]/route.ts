import { auth } from "@clerk/nextjs/server";

/**
 * The only way from this site to the server: /api/x here is /api/admin/x there, with the person's own short-lived token. The browser never sees
 * the server's address, and the server needs no opening for this site. Whether the person may do it is decided over there, at every request.
 */
const NOT_FOUND = () => Response.json({ error: "Not found" }, { status: 404, headers: { "Cache-Control": "no-store" } });
/** Writing a brief waits for the AI, which gets up to 45 seconds over there. Cut off sooner, it would be paid for and never seen. */
export const maxDuration = 60;
const PART = /^[a-z0-9._-]{1,60}$/i;

async function pass(request: Request, { params }: { params: Promise<{ path: string[] }> }): Promise<Response> {
  const backend = process.env.ADMIN_API_URL, { path } = await params;
  if (!backend || path.some((part) => !PART.test(part) || /^\.+$/.test(part))) return NOT_FOUND();
  const change = request.method !== "GET";
  // Another site could make this browser send a change with the session cookie. Only our own pages may.
  if (change && (request.headers.get("sec-fetch-site") ?? "same-origin") !== "same-origin") return NOT_FOUND();
  if (change && !request.headers.get("content-type")?.startsWith("application/json")) return NOT_FOUND();
  const token = await (await auth()).getToken();
  if (!token) return NOT_FOUND();
  try {
    const answer = await fetch(`${backend}/api/admin/${path.join("/")}${new URL(request.url).search}`, {
      method: request.method, body: change ? await request.text() : undefined, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(change && path.join("/") === "briefs" ? 58_000 : 15_000),
      headers: { authorization: `Bearer ${token}`, ...(change && { "content-type": "application/json" }) },
    });
    return new Response(await answer.text(), { status: answer.status, headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" } });
  } catch {
    return Response.json({ error: { message: "The server did not answer. Try again shortly." } }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
export { pass as GET, pass as POST };
