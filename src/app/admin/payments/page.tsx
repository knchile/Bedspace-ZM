import Link from "next/link";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { Download } from "lucide-react";
import { db } from "@/db";
import { payments, users } from "@/db/schema";
import { PageHeader } from "@/components/common/page-header";
import { PaymentStatusBadge } from "@/components/common/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TabLinks } from "@/components/ui/tabs-links";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PAYMENT_PURPOSE_LABELS } from "@/lib/constants";
import { formatDate, formatKwacha } from "@/lib/utils";

const TABS = ["all", "successful", "processing", "pending", "failed", "expired", "cancelled"] as const;

export default async function AdminPayments({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const sp = await searchParams;
  const status = TABS.includes(sp.status as never) ? (sp.status as (typeof TABS)[number]) : "all";
  const q = sp.q?.trim().slice(0, 60);
  const rows = await db
    .select({ p: payments, name: users.name, email: users.email, review: sql<boolean>`coalesce((${payments.metadata}->>'needsReview')::boolean, false)` })
    .from(payments)
    .innerJoin(users, eq(users.id, payments.userId))
    .where(and(status === "all" ? sql`true` : eq(payments.status, status), q ? or(ilike(payments.reference, `%${q}%`), ilike(payments.providerTransactionId, `%${q}%`), ilike(users.email, `%${q}%`)) : sql`true`))
    .orderBy(desc(payments.createdAt))
    .limit(300);
  return (
    <>
      <PageHeader title="Payments" description="All transactions, provider references and reconciliation." actions={<Button asChild variant="outline" size="sm"><a href="/api/admin/export?type=payments"><Download /> Export CSV</a></Button>} />
      <div className="mb-4"><TabLinks active={status} tabs={TABS.map((t) => ({ key: t, href: `?status=${t}`, label: t[0]!.toUpperCase() + t.slice(1) }))} /></div>
      <form className="mb-4 max-w-sm"><input type="hidden" name="status" value={status} /><Input name="q" defaultValue={q} placeholder="Reference, transaction ID or email…" /></form>
      <div className="overflow-hidden rounded-2xl border bg-white shadow-card">
        <Table>
          <TableHeader><TableRow><TableHead>Reference</TableHead><TableHead>Payer</TableHead><TableHead>Purpose</TableHead><TableHead>Amount</TableHead><TableHead>Status</TableHead><TableHead>Provider txn</TableHead><TableHead>Created</TableHead></TableRow></TableHeader>
          <TableBody>
            {rows.map(({ p, name, email, review }) => (
              <TableRow key={p.id}>
                <TableCell><Link href={`/admin/payments/${p.id}`} className="font-mono text-xs font-semibold text-brand-blue hover:underline">{p.reference}</Link>{review && <Badge variant="red" className="ml-1">Review</Badge>}</TableCell>
                <TableCell><span className="block text-sm">{name}</span><span className="text-xs text-muted-foreground">{email}</span></TableCell>
                <TableCell className="text-sm">{PAYMENT_PURPOSE_LABELS[p.purpose]}</TableCell>
                <TableCell className="font-semibold">{formatKwacha(p.amount, { decimals: true })}</TableCell>
                <TableCell><PaymentStatusBadge status={p.status} /><span className="ml-1 text-[10px] uppercase text-muted-foreground">{p.environment}</span></TableCell>
                <TableCell className="font-mono text-xs">{p.providerTransactionId ?? "—"}</TableCell>
                <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{formatDate(p.createdAt, true)}</TableCell>
              </TableRow>
            ))}
            {!rows.length && <TableRow><TableCell colSpan={7} className="py-10 text-center text-muted-foreground">No payments.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
