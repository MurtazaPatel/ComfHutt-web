import { notFound } from "next/navigation";
import ExampleReport from "@/components/landing/ExampleReport";
import IdeaA from "@/components/landing/seven-ideas/IdeaA";
import IdeaB from "@/components/landing/seven-ideas/IdeaB";
import IdeaC from "@/components/landing/seven-ideas/IdeaC";

/** Throwaway page for choosing an idea. Never merge. */
const IDEAS = { today: ExampleReport, a: IdeaA, b: IdeaB, c: IdeaC };

export const metadata = { robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ idea: string }> }) {
  const Idea = IDEAS[(await params).idea as keyof typeof IDEAS];
  if (!Idea) notFound();
  return <Idea />;
}
