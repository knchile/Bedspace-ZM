import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { Bell, BellRing, CalendarCheck, CreditCard, MessageSquareText, ShieldCheck, Building2 } from "lucide-react";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState } from "@/components/common/empty-state";
import { ActionButton } from "@/components/forms/action-button";
import { requireRole } from "@/server/session";
import { markAllNotificationsReadAction } from "@/server/actions/engagement";
import { NotificationLink } from "./notification-link";
import { timeAgo } from "@/lib/utils";

const ICONS: Record<string, typeof Bell> = { booking: CalendarCheck, payment: CreditCard, enquiry: MessageSquareText, verification: ShieldCheck, listing: Building2 };

export default async function NotificationsPage() {
  const me = await requireRole();
  const rows = await db.select().from(notifications).where(eq(notifications.userId, me.id)).orderBy(desc(notifications.createdAt)).limit(100);
  const unread = rows.some((r) => !r.readAt);
  return (
    <>
      <PageHeader title="Notifications" description="Bookings, payments, verification and messages." actions={unread ? <ActionButton action={markAllNotificationsReadAction} variant="outline" size="sm">Mark all as read</ActionButton> : undefined} />
      {rows.length ? (
        <ul className="divide-y overflow-hidden rounded-2xl border bg-white shadow-card">
          {rows.map((n) => {
            const Icon = ICONS[n.type] ?? BellRing;
            return (
              <li key={n.id} className={n.readAt ? "" : "bg-brand-blue-50/40"}>
                <NotificationLink id={n.id} href={n.link ?? "#"} unread={!n.readAt}>
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-brand-blue shadow-sm"><Icon className="size-5" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 font-semibold">{n.title}{!n.readAt && <span className="size-2 rounded-full bg-brand-orange" />}</span>
                    <span className="block text-sm text-muted-foreground">{n.body}</span>
                    <span className="text-xs text-muted-foreground">{timeAgo(n.createdAt)}</span>
                  </span>
                </NotificationLink>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState icon={Bell} title="No notifications" description="We'll let you know about bookings, payments and messages here." action={<Link href="/" className="text-sm font-semibold text-brand-blue">Go home</Link>} />
      )}
    </>
  );
}
