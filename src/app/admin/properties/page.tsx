import Link from "next/link";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { landlordProfiles, properties, users } from "@/db/schema";
import { PageHeader } from "@/components/common/page-header";
import { PropertyStatusBadge, VerificationBadge } from "@/components/common/status-badge";
import { TabLinks } from "@/components/ui/tabs-links";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, formatKwacha } from "@/lib/utils";

const TABS = ["pending_review", "published", "rejected", "suspended", "draft", "archived", "all"] as const;

export default async function AdminProperties({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const sp = await searchParams;
  const status = TABS.includes(sp.status as never) ? (sp.status as (typeof TABS)[number]) : "pending_review";
  const q = sp.q?.trim().slice(0, 80);
  const where = and(status === "all" ? sql`true` : eq(properties.status, status), q ? or(ilike(properties.title, `%${q}%`), ilike(properties.town, `%${q}%`), ilike(users.name, `%${q}%`)) : sql`true`);
  const [rows, counts] = await Promise.all([
    db
      .select({ p: properties, landlord: users.name, vs: landlordProfiles.verificationStatus, reports: sql<number>`(select count(*)::int from reports r where r.property_id = ${properties.id} and r.status in ('open','reviewing'))` })
      .from(properties)
      .innerJoin(users, eq(users.id, properties.landlordId))
      .leftJoin(landlordProfiles, eq(landlordProfiles.userId, properties.landlordId))
      .where(where)
      .orderBy(desc(properties.updatedAt))
      .limit(200),
    db.select({ status: properties.status, n: sql<number>`count(*)::int` }).from(properties).groupBy(properties.status),
  ]);
  const count = (k: string) => (k === "all" ? counts.reduce((a, c) => a + c.n, 0) : counts.find((c) => c.status === k)?.n ?? 0);
  return (
    <>
      <PageHeader title="Listings" description="Review submissions, approve, reject or suspend listings." />
      <div className="mb-4"><TabLinks active={status} tabs={TABS.map((t) => ({ key: t, href: `?status=${t}`, label: t === "pending_review" ? "Pending review" : t[0]!.toUpperCase() + t.slice(1), count: count(t) }))} /></div>
      <form className="mb-4 max-w-sm"><input type="hidden" name="status" value={status} /><Input name="q" defaultValue={q} placeholder="Search title, town or landlord…" /></form>
      <div className="overflow-hidden rounded-2xl border bg-white shadow-card">
        <Table>
          <TableHeader><TableRow><TableHead>Listing</TableHead><TableHead>Landlord</TableHead><TableHead>Price</TableHead><TableHead>Status</TableHead><TableHead>Updated</TableHead></TableRow></TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.p.id}>
                <TableCell><Link href={`/admin/properties/${r.p.id}`} className="font-medium text-brand-blue hover:underline">{r.p.title}</Link><span className="block text-xs text-muted-foreground">{r.p.area}, {r.p.town}{r.reports > 0 && <span className="ml-2 font-semibold text-destructive">{r.reports} report(s)</span>}</span></TableCell>
                <TableCell><span className="block text-sm">{r.landlord}</span><VerificationBadge status={r.vs ?? "unverified"} compact /></TableCell>
                <TableCell>{formatKwacha(r.p.priceMonthly)}</TableCell>
                <TableCell><PropertyStatusBadge status={r.p.status} /></TableCell>
                <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{formatDate(r.p.updatedAt)}</TableCell>
              </TableRow>
            ))}
            {!rows.length && <TableRow><TableCell colSpan={5} className="py-10 text-center text-muted-foreground">Nothing here.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
