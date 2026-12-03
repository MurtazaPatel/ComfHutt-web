import { redirect } from "next/navigation";

// Lens is parked behind a "Coming soon" page until it is rebuilt. The chat
// components in components/dashboard/lens and hooks/useLensSession.ts stay in the
// repo, unused.
export default function LensChatPage() {
  redirect("/dashboard/lens");
}
