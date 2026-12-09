import { desc, eq, ilike } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, users } from "@/db/schema";
import { PageHeader } from "@/components/common/page-header";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/common/pagination";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate } from "@/lib/utils";

const PER = 50;

export default async function AuditLog({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const sp = await searchParams;
  const q = sp.q?.trim().slice(0, 60);
  const page = Math.max(1, Number(sp.page) || 1);
  const where = q ? ilike(auditLogs.action, `%${q}%`) : undefined;
  const rows = await db
    .select({ a: auditLogs, actor: users.name, email: users.email })
    .from(auditLogs)
    .leftJoin(users, eq(users.id, auditLogs.actorId))
    .where(where)
    .orderBy(desc(auditLogs.createdAt))
    .limit(PER + 1)
    .offset((page - 1) * PER);
  const hasMore = rows.length > PER;
  return (
    <>
      <PageHeader title="Audit log" description="Every administrative and security-sensitive action, newest first." />
      <form className="mb-4 max-w-sm"><Input name="q" defaultValue={q} placeholder="Filter by action, e.g. payment, verification…" /></form>
      <div className="overflow-hidden rounded-2xl border bg-white shadow-card">
        <Table>
          <TableHeader><TableRow><TableHead>When</TableHead><TableHead>Actor</TableHead><TableHead>Action</TableHead><TableHead>Entity</TableHead><TableHead>Details</TableHead></TableRow></TableHeader>
          <TableBody>
            {rows.slice(0, PER).map(({ a, actor, email }) => (
              <TableRow key={a.id}>
                <TableCell className="whitespace-nowrap text-xs">{formatDate(a.createdAt, true)}</TableCell>
                <TableCell className="text-sm">{actor ?? "System"}{email && <span className="block text-xs text-muted-foreground">{email}</span>}</TableCell>
                <TableCell><code className="text-xs">{a.action}</code></TableCell>
                <TableCell className="text-xs">{a.entityType}<span className="block font-mono text-[10px] text-muted-foreground">{a.entityId}</span></TableCell>
                <TableCell><pre className="max-h-24 max-w-md overflow-auto whitespace-pre-wrap break-all text-[11px] text-muted-foreground">{JSON.stringify(a.details)}</pre></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <Pagination page={page} pages={hasMore ? page + 1 : page} makeHref={(p) => `?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) })}`} />
    </>
  );
}
