import { sql } from "drizzle-orm";
import { Download } from "lucide-react";
import { db } from "@/db";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { GrowthChart, RevenueChart, DonutChart } from "@/components/admin/charts";
import { growthSeries, revenueByPurpose, listingsByTown, adminStats } from "@/server/queries/admin";
import { PAYMENT_PURPOSE_LABELS } from "@/lib/constants";
import { formatKwacha } from "@/lib/utils";

export default async function Analytics() {
  const [s, series, purposes, towns, funnel, topInst] = await Promise.all([
    adminStats(),
    growthSeries(12),
    revenueByPurpose(),
    listingsByTown(),
    db.execute<{ status: string; count: number }>(sql`select status::text, count(*)::int as count from bookings group by status order by count desc`),
    db.execute<{ name: string; count: number }>(sql`select coalesce(i.short_name, i.name) as name, count(p.id)::int as count from institutions i join properties p on p.institution_id = i.id and p.status = 'published' group by 1 order by 2 desc limit 8`),
  ]);
  const exports = [
    ["payments", "Payments"], ["bookings", "Bookings"], ["properties", "Listings"], ["users", "Users"],
  ] as const;
  return (
    <>
      <PageHeader title="Reports & analytics" description="Revenue counts only verified live payments. Test/sandbox transactions are excluded." />
      <div className="mb-5 flex flex-wrap gap-2">{exports.map(([t, l]) => <Button key={t} asChild size="sm" variant="outline"><a href={`/api/admin/export?type=${t}`}><Download /> {l} CSV</a></Button>)}</div>
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border bg-white p-5 shadow-card"><h2 className="font-semibold">Revenue (12 months)</h2><p className="text-sm text-muted-foreground">Total {formatKwacha(s.revenue)} · last 30 days {formatKwacha(s.revenue30)}</p><RevenueChart data={series.map((r) => ({ month: r.month, revenue: r.revenue }))} /></section>
        <section className="rounded-2xl border bg-white p-5 shadow-card"><h2 className="font-semibold">Growth (12 months)</h2><GrowthChart data={series} /></section>
        <section className="rounded-2xl border bg-white p-5 shadow-card">
          <h2 className="font-semibold">Revenue by fee type</h2>
          <ul className="mt-3 grid gap-2 text-sm">
            {purposes.map((p) => <li key={p.purpose} className="flex justify-between rounded-xl bg-surface p-3"><span>{PAYMENT_PURPOSE_LABELS[p.purpose as keyof typeof PAYMENT_PURPOSE_LABELS] ?? p.purpose} <span className="text-muted-foreground">({p.count})</span></span><span className="font-semibold">{formatKwacha(p.total)}</span></li>)}
            {!purposes.length && <li className="text-muted-foreground">No live revenue yet.</li>}
          </ul>
        </section>
        <section className="rounded-2xl border bg-white p-5 shadow-card"><h2 className="font-semibold">Booking outcomes</h2><DonutChart data={funnel.rows.map((r) => ({ name: r.status.replace("_", " "), value: r.count }))} /></section>
        <section className="rounded-2xl border bg-white p-5 shadow-card"><h2 className="font-semibold">Live listings by town</h2><DonutChart data={towns.map((t) => ({ name: t.town, value: t.count }))} /></section>
        <section className="rounded-2xl border bg-white p-5 shadow-card">
          <h2 className="font-semibold">Top institutions by listings</h2>
          <ul className="mt-3 grid gap-2 text-sm">{topInst.rows.map((r) => <li key={r.name} className="flex justify-between rounded-xl bg-surface p-3"><span>{r.name}</span><span className="font-semibold">{r.count}</span></li>)}</ul>
        </section>
      </div>
    </>
  );
}
