import { ClerkProvider } from "@clerk/nextjs";

export default function ScoreLayout({ children }: { children: React.ReactNode }) {
  return <ClerkProvider>{children}</ClerkProvider>;
}
