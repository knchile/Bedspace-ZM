import { redirect } from "next/navigation";
import { dashboardPath, requireRole } from "@/server/session";

export default async function DashboardRedirect() {
  const me = await requireRole();
  redirect(dashboardPath(me.role));
}
