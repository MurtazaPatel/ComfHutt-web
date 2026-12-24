import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { withReturn } from "./return-path";

/**
 * For a private page, before anything of it is made: nobody signed in means the sign-in page, and back here afterwards.
 * proxy.ts asks as well. This is the second lock, for an address that reaches the page some other way.
 */
export async function requireAccount(path: string): Promise<void> {
  const { userId } = await auth();
  if (!userId) redirect(withReturn("/signin", path));
}
