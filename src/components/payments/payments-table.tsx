import Link from "next/link";
import { CreditCard } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { PaymentStatusBadge } from "@/components/common/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PAYMENT_PURPOSE_LABELS } from "@/lib/constants";
import { formatDate, formatKwacha } from "@/lib/utils";
import type { Payment } from "@/db/schema";

export function PaymentsTable({ rows, linkBase = "/pay" }: { rows: Payment[]; linkBase?: string }) {
  if (!rows.length) return <EmptyState icon={CreditCard} title="No payments yet" description="Payments you make on BedSpaceZM will appear here." />;
  return (
    <div className="overflow-hidden rounded-2xl border bg-white shadow-card">
      <Table>
        <TableHeader>
          <TableRow><TableHead>Reference</TableHead><TableHead>Description</TableHead><TableHead>Amount</TableHead><TableHead>Status</TableHead><TableHead>Date</TableHead></TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((p) => (
            <TableRow key={p.id}>
              <TableCell><Link href={`${linkBase}/${linkBase === "/pay" ? p.reference : p.id}`} className="font-mono text-xs font-semibold text-brand-blue hover:underline">{p.reference}</Link></TableCell>
              <TableCell><span className="block max-w-xs truncate">{p.description}</span><span className="text-xs text-muted-foreground">{PAYMENT_PURPOSE_LABELS[p.purpose]}</span></TableCell>
              <TableCell className="font-semibold">{formatKwacha(p.amount, { decimals: true })}</TableCell>
              <TableCell><PaymentStatusBadge status={p.status} /></TableCell>
              <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{formatDate(p.createdAt, true)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
