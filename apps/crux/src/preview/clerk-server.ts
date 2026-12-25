import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { parseAccount, PREVIEW_COOKIE } from "./account";

/** Stands in for "@clerk/nextjs/server" in the local preview only (see next.config.ts). Same rules, invented account. */
class SignInNeeded extends Error {}

/** For a page that checks the account itself. */
export async function auth() {
  return { userId: parseAccount((await cookies()).get(PREVIEW_COOKIE)?.value)?.id ?? null };
}

export function createRouteMatcher(patterns: string[]) {
  const rules = patterns.map((pattern) => new RegExp(`^${pattern}/?$`));
  return (request: NextRequest) => rules.some((rule) => rule.test(request.nextUrl.pathname));
}

type Handler = (auth: { protect: () => Promise<void> }, request: NextRequest) => Promise<Response | undefined | void>;

export function clerkMiddleware(handler: Handler, options: { signInUrl: string }) {
  return async (request: NextRequest, _event: NextFetchEvent) => {
    const signedIn = parseAccount(request.cookies.get(PREVIEW_COOKIE)?.value) !== null;
    try {
      return await handler({ protect: async () => { if (!signedIn) throw new SignInNeeded(); } }, request) ?? NextResponse.next();
    } catch (error) {
      if (!(error instanceof SignInNeeded)) throw error;
      const signIn = new URL(options.signInUrl, request.url);
      signIn.searchParams.set("redirect_url", new URL(request.nextUrl.pathname + request.nextUrl.search, process.env.PREVIEW_SITE ?? request.url).href);
      return NextResponse.redirect(signIn);
    }
  };
}
