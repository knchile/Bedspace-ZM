import { DashboardShell } from "@/components/dashboard/shell";
import { adminNav, landlordNav, studentNav } from "@/server/nav";
import { requireRole } from "@/server/session";

export const metadata = { robots: { index: false } };

export default async function SharedLayout({ children }: { children: React.ReactNode }) {
  const me = await requireRole();
  const nav = me.role === "admin" ? await adminNav() : me.role === "landlord" ? await landlordNav(me.id) : await studentNav(me.id);
  return <DashboardShell nav={nav} title={me.role === "admin" ? "Admin" : me.role === "landlord" ? "Landlord" : "Student"}>{children}</DashboardShell>;
}
