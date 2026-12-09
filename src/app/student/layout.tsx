import { DashboardShell } from "@/components/dashboard/shell";
import { studentNav } from "@/server/nav";
import { requireRole } from "@/server/session";

export const metadata = { robots: { index: false } };

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const me = await requireRole("student");
  return <DashboardShell nav={await studentNav(me.id)} title="Student">{children}</DashboardShell>;
}
