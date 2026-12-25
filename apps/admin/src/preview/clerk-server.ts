import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";

/** The local preview only. The "token" is the role to look as, and only scripts/admin-preview.ts of the backend accepts it. */
export const auth = async () => {
  const role = (await cookies()).get("preview-role")?.value ?? "owner";
  return { userId: "preview", getToken: async () => `preview-${role}` };
};
export const clerkMiddleware = () => (_request: NextRequest) => NextResponse.next();
