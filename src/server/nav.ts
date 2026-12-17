import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { bookings, enquiries, landlordVerifications, properties, reports } from "@/db/schema";
import type { NavItem } from "@/components/dashboard/side-nav";

export async function studentNav(userId: string): Promise<NavItem[]> {
  const [r] = await db.execute<{ replied: number; accepted: number }>(sql`
    select
      (select count(*)::int from enquiries where student_id = ${userId} and status = 'replied') as replied,
      (select count(*)::int from bookings where student_id = ${userId} and status in ('accepted','awaiting_payment')) as accepted
  `).then((x) => x.rows);
  return [
    { href: "/student", label: "Overview", icon: "LayoutDashboard", exact: true },
    { href: "/student/favourites", label: "Saved", icon: "Heart" },
    { href: "/student/enquiries", label: "Enquiries", icon: "MessageSquareText", badge: r?.replied },
    { href: "/student/bookings", label: "Bookings", icon: "CalendarCheck", badge: r?.accepted },
    { href: "/student/payments", label: "Payments", icon: "CreditCard" },
    { href: "/student/profile", label: "Profile", icon: "User" },
    { href: "/notifications", label: "Notifications", icon: "Bell" },
    { href: "/account", label: "Account", icon: "Settings" },
  ];
}

export async function landlordNav(userId: string): Promise<NavItem[]> {
  const [[e], [b]] = await Promise.all([
    db.select({ n: sql<number>`count(*)::int` }).from(enquiries).where(and(eq(enquiries.landlordId, userId), eq(enquiries.status, "open"))),
    db.select({ n: sql<number>`count(*)::int` }).from(bookings).where(and(eq(bookings.landlordId, userId), eq(bookings.status, "pending"))),
  ]);
  return [
    { href: "/landlord", label: "Overview", icon: "LayoutDashboard", exact: true },
    { href: "/landlord/properties", label: "Properties", icon: "Building2" },
    { href: "/landlord/enquiries", label: "Enquiries", icon: "MessageSquareText", badge: e?.n },
    { href: "/landlord/bookings", label: "Bookings", icon: "CalendarCheck", badge: b?.n },
    { href: "/landlord/payments", label: "Payments", icon: "CreditCard" },
    { href: "/landlord/verification", label: "Verification", icon: "ShieldCheck" },
    { href: "/landlord/profile", label: "Profile", icon: "User" },
    { href: "/notifications", label: "Notifications", icon: "Bell" },
    { href: "/account", label: "Account", icon: "Settings" },
  ];
}

export async function adminNav(): Promise<NavItem[]> {
  const [[v], [p], [r]] = await Promise.all([
    db.select({ n: sql<number>`count(*)::int` }).from(landlordVerifications).where(eq(landlordVerifications.status, "pending")),
    db.select({ n: sql<number>`count(*)::int` }).from(properties).where(eq(properties.status, "pending_review")),
    db.select({ n: sql<number>`count(*)::int` }).from(reports).where(inArray(reports.status, ["open", "reviewing"])),
  ]);
  return [
    { href: "/admin", label: "Overview", icon: "LayoutDashboard", exact: true },
    { href: "/admin/verifications", label: "Verifications", icon: "ShieldCheck", badge: v?.n },
    { href: "/admin/properties", label: "Listings", icon: "Building2", badge: p?.n },
    { href: "/admin/reports", label: "Reports", icon: "Flag", badge: r?.n },
    { href: "/admin/users", label: "Users", icon: "Users" },
    { href: "/admin/spam", label: "Spam cleanup", icon: "ShieldAlert" },
    { href: "/admin/bookings", label: "Bookings & enquiries", icon: "CalendarCheck" },
    { href: "/admin/payments", label: "Payments", icon: "Wallet" },
    { href: "/admin/institutions", label: "Institutions", icon: "GraduationCap" },
    { href: "/admin/analytics", label: "Reports & revenue", icon: "FileBarChart" },
    { href: "/admin/settings", label: "Settings & fees", icon: "Settings" },
    { href: "/admin/audit-log", label: "Audit log", icon: "ScrollText" },
  ];
}
