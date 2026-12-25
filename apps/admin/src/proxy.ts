import { clerkMiddleware } from "@clerk/nextjs/server";

/** Everything but the sign-in page needs a session. Whether that person may see anything is decided by the server behind /api, never here. */
export default clerkMiddleware(async (auth, request) => {
  if (!/^\/signin(?:\/|$)/.test(request.nextUrl.pathname)) await auth.protect();
}, { signInUrl: "/signin" });

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt).*)"] };
