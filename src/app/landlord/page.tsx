import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { ArrowRight, Building2, CalendarCheck, Eye, MessageSquareText, Plus, ShieldCheck, Wallet } from "lucide-react";
import { db } from "@/db";
import { landlordProfiles, properties } from "@/db/schema";
import { PageHeader } from "@/components/common/page-header";
import { StatCard } from "@/components/common/stat-card";
import { PropertyStatusBadge, VerificationBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import { ViewsChart } from "@/components/landlord/views-chart";
import { requireRole } from "@/server/session";
import { formatKwacha } from "@/lib/utils";

export default async function LandlordHome() {
  const me = await requireRole("landlord");
  const [[profile], stats, props, bookingSeries] = await Promise.all([
    db.select().from(landlordProfiles).where(eq(landlordProfiles.userId, me.id)),
    db.execute<{ total: number; live: number; pending: number; views: number; rooms: number; enq: number; book: number; confirmed: number }>(sql`
      select
        (select count(*)::int from properties where landlord_id = ${me.id}) as total,
        (select count(*)::int from properties where landlord_id = ${me.id} and status = 'published') as live,
        (select count(*)::int from properties where landlord_id = ${me.id} and status = 'pending_review') as pending,
        (select coalesce(sum(view_count),0)::int from properties where landlord_id = ${me.id}) as views,
        (select coalesce(sum(available_rooms),0)::int from properties where landlord_id = ${me.id} and status = 'published') as rooms,
        (select count(*)::int from enquiries where landlord_id = ${me.id} and status = 'open') as enq,
        (select count(*)::int from bookings where landlord_id = ${me.id} and status = 'pending') as book,
        (select count(*)::int from bookings where landlord_id = ${me.id} and status = 'confirmed') as confirmed
    `).then((r) => r.rows[0]!),
    db
      .select({
        id: properties.id, title: properties.title, slug: properties.slug, status: properties.status, viewCount: properties.viewCount, availableRooms: properties.availableRooms, totalRooms: properties.totalRooms, priceMonthly: properties.priceMonthly,
        enquiries: sql<number>`(select count(*)::int from enquiries e where e.property_id = ${properties.id})`,
        bookings: sql<number>`(select count(*)::int from bookings b where b.property_id = ${properties.id})`,
      })
      .from(properties)
      .where(eq(properties.landlordId, me.id))
      .orderBy(desc(properties.viewCount))
      .limit(6),
    db.execute<{ month: string; requests: number; confirmed: number }>(sql`
      select to_char(date_trunc('month', m), 'Mon') as month,
        (select count(*)::int from bookings b where b.landlord_id = ${me.id} and date_trunc('month', b.created_at) = m) as requests,
        (select count(*)::int from bookings b where b.landlord_id = ${me.id} and b.status = 'confirmed' and date_trunc('month', b.created_at) = m) as confirmed
      from generate_series(date_trunc('month', now()) - interval '5 months', date_trunc('month', now()), interval '1 month') m
    `).then((r) => r.rows),
  ]);
  const vs = profile?.verificationStatus ?? "unverified";

  return (
    <>
      <PageHeader title={`Welcome, ${me.name.split(" ")[0]}`} description="Manage your listings, enquiries and bookings." actions={<Button asChild variant="orange"><Link href="/landlord/properties/new"><Plus /> Add property</Link></Button>} />
      {vs !== "verified" && (
        <Link href="/landlord/verification" className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-brand-blue/20 bg-brand-blue-50 p-4">
          <span className="flex items-center gap-3"><ShieldCheck className="size-6 shrink-0 text-brand-blue" /><span className="text-sm"><strong>{vs === "pending" ? "Verification under review." : "Get verified."}</strong> {vs === "pending" ? "We'll notify you once an administrator has reviewed your documents." : "Verified landlords get more enquiries. Submit your NRC and proof of ownership."}</span></span>
          <VerificationBadge status={vs} />
        </Link>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Live listings" value={stats.live} icon={Building2} tone="green" hint={`${stats.total} total · ${stats.pending} in review`} />
        <StatCard label="Listing views" value={stats.views.toLocaleString()} icon={Eye} tone="blue" />
        <StatCard label="Open enquiries" value={stats.enq} icon={MessageSquareText} tone="orange" />
        <StatCard label="Pending bookings" value={stats.book} icon={CalendarCheck} tone="gray" hint={`${stats.confirmed} confirmed · ${stats.rooms} rooms free`} />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1.2fr_1fr]">
        <section className="rounded-2xl border bg-white p-5 shadow-card">
          <h2 className="font-semibold">Booking requests (last 6 months)</h2>
          <ViewsChart data={bookingSeries} />
        </section>
        <section className="rounded-2xl border bg-white p-5 shadow-card">
          <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Listing performance</h2><Link href="/landlord/properties" className="text-sm font-semibold text-brand-blue">All properties</Link></div>
          {props.length ? (
            <ul className="divide-y">
              {props.map((p) => (
                <li key={p.id} className="py-3">
                  <Link href={`/landlord/properties/${p.id}/edit`} className="flex items-center justify-between gap-3">
                    <span className="min-w-0"><span className="block truncate text-sm font-medium">{p.title}</span><span className="text-xs text-muted-foreground">{p.viewCount} views · {p.enquiries} enquiries · {p.bookings} bookings · {p.availableRooms}/{p.totalRooms} free · {formatKwacha(p.priceMonthly)}</span></span>
                    <PropertyStatusBadge status={p.status} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="py-8 text-center"><p className="text-sm text-muted-foreground">You haven&apos;t added any properties yet.</p><Button asChild className="mt-4"><Link href="/landlord/properties/new">Add your first property <ArrowRight /></Link></Button></div>
          )}
        </section>
      </div>
      <p className="mt-6 flex items-center gap-2 text-xs text-muted-foreground"><Wallet className="size-4" /> Rent and deposits are paid directly between you and the student. BedSpaceZM only collects platform fees shown in Payments.</p>
    </>
  );
}
