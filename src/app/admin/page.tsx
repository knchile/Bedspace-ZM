import Link from "next/link";
import { ArrowRight, Building2, CalendarCheck, Clock, Flag, GraduationCap, ShieldCheck, Users, Wallet, Home } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { StatCard } from "@/components/common/stat-card";
import { GrowthChart, RevenueChart, DonutChart } from "@/components/admin/charts";
import { adminStats, growthSeries, listingsByTown } from "@/server/queries/admin";
import { paymentsAvailability } from "@/server/payments/provider";
import { formatKwacha } from "@/lib/utils";

export default async function AdminHome() {
  const [s, series, towns] = await Promise.all([adminStats(), growthSeries(6), listingsByTown()]);
  const pay = paymentsAvailability();
  const queues = [
    { href: "/admin/verifications", label: "Landlord verifications", n: s.verifications, icon: ShieldCheck },
    { href: "/admin/properties?status=pending_review", label: "Listings to review", n: s.pending, icon: Building2 },
    { href: "/admin/reports", label: "Open reports", n: s.reports, icon: Flag },
    { href: "/admin/payments?status=processing", label: "Open payments", n: s.payments_open, icon: Clock },
  ];
  return (
    <>
      <PageHeader title="Admin overview" description="Platform health at a glance." />
      {!pay.available && (
        <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <strong>Payments are not live.</strong> {pay.reason} <Link href="/admin/settings#payments" className="font-semibold underline">Payment settings</Link>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Students" value={s.students} icon={GraduationCap} tone="blue" />
        <StatCard label="Landlords" value={s.landlords} icon={Users} tone="orange" hint={`${s.verified_landlords} verified`} />
        <StatCard label="Properties" value={s.properties} icon={Home} tone="gray" hint={`${s.active} active · ${s.pending} pending`} />
        <StatCard label="Revenue (live)" value={formatKwacha(s.revenue)} icon={Wallet} tone="green" hint={`${formatKwacha(s.revenue30)} last 30 days`} />
        <StatCard label="Active listings" value={s.active} icon={Building2} tone="green" />
        <StatCard label="Pending listings" value={s.pending} icon={Clock} tone="orange" />
        <StatCard label="Bookings" value={s.bookings} icon={CalendarCheck} tone="blue" hint={`${s.confirmed} confirmed`} />
        <StatCard label="Suspended accounts" value={s.suspended} icon={Flag} tone="gray" />
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {queues.map((q) => (
          <Link key={q.href} href={q.href} className="flex items-center justify-between rounded-2xl border bg-white p-4 shadow-card transition hover:shadow-card-hover">
            <span className="flex items-center gap-3"><q.icon className="size-5 text-brand-blue" /><span className="text-sm font-medium">{q.label}</span></span>
            <span className="flex items-center gap-2"><span className={`rounded-full px-2.5 py-0.5 text-sm font-bold ${q.n ? "bg-brand-orange text-white" : "bg-surface text-muted-foreground"}`}>{q.n}</span><ArrowRight className="size-4 text-muted-foreground" /></span>
          </Link>
        ))}
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border bg-white p-5 shadow-card"><h2 className="mb-4 font-semibold">Sign-ups & new listings</h2><GrowthChart data={series} /></section>
        <section className="rounded-2xl border bg-white p-5 shadow-card"><h2 className="mb-4 font-semibold">Platform revenue (verified live payments)</h2><RevenueChart data={series} /></section>
        <section className="rounded-2xl border bg-white p-5 shadow-card xl:col-span-2"><h2 className="mb-4 font-semibold">Active listings by town</h2><DonutChart data={towns.map((t) => ({ name: t.town, value: t.count }))} /></section>
      </div>
    </>
  );
}
