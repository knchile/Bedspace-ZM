import { DashboardShell } from "@/components/dashboard/shell";
import { adminNav } from "@/server/nav";
import { requireRole } from "@/server/session";

export const metadata = { robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireRole("admin");
  return <DashboardShell nav={await adminNav()} title="Admin">{children}</DashboardShell>;
}
