import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { ASK_CHAT_ENABLED } from "@/config/ask";
import { isPrivatePath } from "@/lib/auth/routes";

export const isPublicRoute = createRouteMatcher([
  "/",
  "/signin(.*)",
  "/signup(.*)",
  "/forgot-password(.*)",
  "/__clerk/(.*)",
  // Anonymous scoring (WS2): 3 free scores, no signup — quota is enforced
  // server-side (crux_anon_quota / crux_ip_compute_ledger), never trusted
  // client-side. Everything else under /dashboard stays protected.
  // /score is the anon "start scoring" landing page (Get Started destination);
  // /score/[id] is the result page — both need to be listed since the
  // wildcard pattern requires the trailing slash and won't match the bare route.
  "/score",
  "/score/(.*)",
  // SEO (WS4): robots.txt/sitemap.xml aren't covered by the matcher's static-file
  // extension exclusion below (.txt/.xml aren't in that list), so without this
  // Clerk redirects crawlers to /signin instead of serving the actual file.
  "/robots.txt",
  "/sitemap.xml",
  "/llms.txt",
  "/opengraph-image(.*)",
  // Legal: the Disclaimer, Terms, Privacy Policy and the dispute and correction
  // process have to be readable without an account. A correction process behind
  // a sign-in wall is not a published correction process, and the Disclaimer is
  // what a developer served an adverse grade is pointed at from every grade
  // surface — including in a legal notice, by someone who will never sign up.
  "/disclaimer",
  "/terms",
  "/privacy",
  "/dispute",
  // Same reasoning, and it is the load-bearing one: the landing page's central
  // claim is that the method is published, with "Read the method" pointing here.
  // A published method behind a sign-in wall is not published, and the link
  // would have bounced an anonymous reader to /signin.
  "/methodology",
  // D59 fact-sheet pages: public reading, but the backend 404s unless the feature flag is on
  // or a founder preview token is supplied, so listing the route here exposes nothing by itself.
  "/projects/(.*)/facts",
  // Shared grade cards and their opengraph-image: a share link has to open for
  // someone with no account, and link-preview crawlers cannot sign in.
  "/card(.*)",
  // FG1 public grades, QR entry and the rollback page: no account or quota (D-18).
  "/p/(.*)",
  "/e",
  "/preview-paused",
  "/contact",
  // Reading pages for buyers: the guides and the list of graded projects.
  "/guides(.*)",
  "/projects",
  // Called by our backend with its own secret; there is no signed-in person.
  "/api/purge",
  // The chat needs no account. Its Saved, Compare and Checklist screens explain themselves to someone
  // signed out, and hold nothing on the server to protect. Off with the chat switch.
  ...(ASK_CHAT_ENABLED ? ["/ask", "/ask/(.*)"] : []),
]);

export default clerkMiddleware(
  async (auth, request) => {
    const { pathname } = request.nextUrl;
    const chatRoute = ASK_CHAT_ENABLED && (pathname === "/ask" || pathname.startsWith("/ask/"));
    const fg1Route = pathname === "/" || pathname.startsWith("/p/") || pathname === "/projects" || pathname.startsWith("/guides") || pathname === "/llms.txt" || chatRoute;
    const siteLive = process.env.FG1_SITE_LIVE === "1" || (process.env.NODE_ENV === "development" && process.env.FG1_SITE_LIVE !== "0");
    if (fg1Route && !siteLive) {
      return NextResponse.rewrite(new URL("/preview-paused", request.url));
    }
    // A private page asks for sign-in. An address that is on neither list has no page: it goes on to the
    // not-found page, signed in or not. routes.test.ts keeps the two lists complete.
    // The private list comes first: /ask/reports and /ask/settings lie under an address that is otherwise public.
    // Our own backend calls /api/purge with a secret, so exactly that address stays open.
    if (isPrivatePath(pathname) && pathname !== "/api/purge") {
      await auth.protect();
    }
  },
  {
    signInUrl: "/signin",
    signUpUrl: "/signup",
    afterSignInUrl: "/dashboard",
    afterSignUpUrl: "/onboarding",
  }
);

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/__clerk/(.*)",
    "/(api|trpc)(.*)",
  ],
};