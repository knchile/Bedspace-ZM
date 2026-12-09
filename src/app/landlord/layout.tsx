import { DashboardShell } from "@/components/dashboard/shell";
import { landlordNav } from "@/server/nav";
import { requireRole } from "@/server/session";

export const metadata = { robots: { index: false } };

export default async function LandlordLayout({ children }: { children: React.ReactNode }) {
  const me = await requireRole("landlord");
  return <DashboardShell nav={await landlordNav(me.id)} title="Landlord">{children}</DashboardShell>;
}
