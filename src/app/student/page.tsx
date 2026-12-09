import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { ArrowRight, CalendarCheck, CreditCard, Heart, MessageSquareText, Search } from "lucide-react";
import { db } from "@/db";
import { bookings, favourites, notifications, properties, studentProfiles, institutions, enquiries, payments } from "@/db/schema";
import { PageHeader } from "@/components/common/page-header";
import { StatCard } from "@/components/common/stat-card";
import { BookingStatusBadge } from "@/components/common/status-badge";
import { PropertyGrid } from "@/components/property/property-card";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/server/session";
import { searchProperties } from "@/server/queries/properties";
import { getFavouriteIds } from "@/server/queries/user";
import { formatDate, timeAgo } from "@/lib/utils";

export default async function StudentHome() {
  const me = await requireRole("student");
  const [[profile], counts, recentBookings, notes] = await Promise.all([
    db.select({ inst: institutions }).from(studentProfiles).leftJoin(institutions, eq(institutions.id, studentProfiles.institutionId)).where(eq(studentProfiles.userId, me.id)),
    db.execute<{ favs: number; active: number; enq: number; paid: number }>(sql`
      select
        (select count(*)::int from ${favourites} where user_id = ${me.id}) as favs,
        (select count(*)::int from ${bookings} where student_id = ${me.id} and status in ('pending','accepted','awaiting_payment','confirmed')) as active,
        (select count(*)::int from ${enquiries} where student_id = ${me.id} and status <> 'closed') as enq,
        (select count(*)::int from ${payments} where user_id = ${me.id} and status = 'successful') as paid
    `).then((r) => r.rows[0]!),
    db
      .select({ b: bookings, title: properties.title, slug: properties.slug })
      .from(bookings)
      .innerJoin(properties, eq(properties.id, bookings.propertyId))
      .where(eq(bookings.studentId, me.id))
      .orderBy(desc(bookings.createdAt))
      .limit(5),
    db.select().from(notifications).where(eq(notifications.userId, me.id)).orderBy(desc(notifications.createdAt)).limit(5),
  ]);
  const inst = profile?.inst;
  const [recs, favs] = await Promise.all([
    searchProperties(inst ? { institution: inst.slug, available: "1" } : { available: "1" }),
    getFavouriteIds(me.id),
  ]);
  const needsAction = recentBookings.filter((r) => ["accepted", "awaiting_payment"].includes(r.b.status));

  return (
    <>
      <PageHeader title={`Hi, ${me.name.split(" ")[0]} 👋`} description={inst ? `Finding accommodation near ${inst.shortName ?? inst.name}` : "Welcome to your student dashboard"} actions={<Button asChild><Link href="/search"><Search /> Search accommodation</Link></Button>} />
      {needsAction.map((r) => (
        <Link key={r.b.id} href={`/student/bookings/${r.b.id}`} className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-brand-green/30 bg-brand-green-50 p-4 text-sm">
          <span><strong>Action needed:</strong> your booking for “{r.title}” was accepted. Confirm it {r.b.paymentDueAt ? `before ${formatDate(r.b.paymentDueAt, true)}` : "soon"}.</span>
          <ArrowRight className="size-4 shrink-0" />
        </Link>
      ))}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Saved" value={counts.favs} icon={Heart} tone="orange" />
        <StatCard label="Active bookings" value={counts.active} icon={CalendarCheck} tone="green" />
        <StatCard label="Conversations" value={counts.enq} icon={MessageSquareText} tone="blue" />
        <StatCard label="Payments" value={counts.paid} icon={CreditCard} tone="gray" />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border bg-white p-5 shadow-card">
          <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Recent bookings</h2><Link href="/student/bookings" className="text-sm font-semibold text-brand-blue">View all</Link></div>
          {recentBookings.length ? (
            <ul className="divide-y">
              {recentBookings.map((r) => (
                <li key={r.b.id}><Link href={`/student/bookings/${r.b.id}`} className="flex items-center justify-between gap-3 py-3"><span className="min-w-0"><span className="block truncate text-sm font-medium">{r.title}</span><span className="text-xs text-muted-foreground">Move in {formatDate(r.b.moveInDate)} · {r.b.reference}</span></span><BookingStatusBadge status={r.b.status} /></Link></li>
              ))}
            </ul>
          ) : <p className="py-6 text-center text-sm text-muted-foreground">No bookings yet.</p>}
        </section>
        <section className="rounded-2xl border bg-white p-5 shadow-card">
          <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Notifications</h2><Link href="/notifications" className="text-sm font-semibold text-brand-blue">View all</Link></div>
          {notes.length ? (
            <ul className="divide-y">
              {notes.map((n) => (
                <li key={n.id} className="py-3"><Link href={n.link ?? "/notifications"} className="block"><span className="flex items-center gap-2 text-sm font-medium">{!n.readAt && <span className="size-2 rounded-full bg-brand-orange" />}{n.title}</span><span className="line-clamp-1 text-xs text-muted-foreground">{n.body} · {timeAgo(n.createdAt)}</span></Link></li>
              ))}
            </ul>
          ) : <p className="py-6 text-center text-sm text-muted-foreground">You&apos;re all caught up.</p>}
        </section>
      </div>
      {recs.rows.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-4 text-lg font-semibold">{inst ? `Available near ${inst.shortName ?? inst.name}` : "Available now"}</h2>
          <PropertyGrid items={recs.rows.slice(0, 3)} favourites={favs} className="xl:grid-cols-3" />
        </section>
      )}
    </>
  );
}
