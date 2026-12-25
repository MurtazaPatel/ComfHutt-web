import { timingSafeEqual } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { gradeTag, GRADES_TAG } from "@/lib/fg1-server";

/**
 * The backend calls this after a grade is hidden, pinned or worked out again, so nobody keeps reading the old one from the
 * website's own page store for up to an hour. Off (404) until CGM21_PURGE_SECRET is set, to the same value on both sides.
 * Backend side: src/modules/crux/cgm21/api/purge.ts.
 */
export const dynamic = "force-dynamic";

const MAX_PATHS = 50;
const NOW = { expire: 0 };                       // drop it at once; the next reader waits for the new page and never sees the old one

function allowed(given: string | null, secret: string): boolean {
  const a = Buffer.from(given ?? ""), b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request): Promise<Response> {
  const secret = process.env.CGM21_PURGE_SECRET ?? "";
  if (secret.length < 24) return Response.json({ error: "not_found" }, { status: 404 });
  if (!allowed(request.headers.get("x-purge-secret"), secret)) return Response.json({ error: "forbidden" }, { status: 403 });

  const body = (await request.json().catch(() => null)) as { all?: unknown; paths?: unknown } | null;
  if (body?.all === true) {
    revalidateTag(GRADES_TAG, NOW);
    revalidatePath("/", "layout");
    return Response.json({ ok: true, purged: "all" });
  }
  const paths = body?.paths;
  if (!Array.isArray(paths) || paths.length === 0 || paths.length > MAX_PATHS) return Response.json({ error: "bad_request" }, { status: 400 });
  const ids = paths.map((path) => (typeof path === "string" ? /^\/p\/(\d{1,10})$/.exec(path)?.[1] : undefined));
  if (ids.some((id) => !id)) return Response.json({ error: "bad_request" }, { status: 400 });
  for (const id of ids as string[]) {
    revalidateTag(gradeTag(id), NOW);            // the stored answer, shared by the page and its link picture
    revalidatePath(`/p/${id}`);
    revalidatePath(`/gu/p/${id}`);               // the same page in Gujarati
  }
  return Response.json({ ok: true, purged: ids.length });
}
