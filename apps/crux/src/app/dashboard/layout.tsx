import { ClerkProvider } from "@clerk/nextjs";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import DashboardFeedback from "@/components/free-grade/DashboardFeedback";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ClerkProvider><DashboardShell>{children}</DashboardShell><DashboardFeedback /></ClerkProvider>;
}
