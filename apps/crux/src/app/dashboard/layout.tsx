import { DashboardShell } from "@/components/dashboard/DashboardShell";
import DashboardFeedback from "@/components/free-grade/DashboardFeedback";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <><DashboardShell>{children}</DashboardShell><DashboardFeedback /></>;
}
