import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { parseAccount, PREVIEW_COOKIE } from "./account";

/** Stands in for "@clerk/nextjs/server" in the local preview only (see next.config.ts). Same rules, invented account. */
class SignInNeeded extends Error {}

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
      return NextResponse.redirect(new URL(options.signInUrl, request.url));
    }
  };
}
