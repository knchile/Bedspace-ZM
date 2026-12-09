import Link from "next/link";
import { asc, sql } from "drizzle-orm";
import { Plus } from "lucide-react";
import { db } from "@/db";
import { institutions } from "@/db/schema";
import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default async function AdminInstitutions() {
  const rows = await db
    .select({ i: institutions, listings: sql<number>`(select count(*)::int from properties p where p.institution_id = ${institutions.id} and p.status = 'published')` })
    .from(institutions)
    .orderBy(asc(institutions.name));
  return (
    <>
      <PageHeader title="Institutions" description="Universities and colleges students can search by." actions={<Button asChild size="sm"><Link href="/admin/institutions/new"><Plus /> Add institution</Link></Button>} />
      <div className="overflow-hidden rounded-2xl border bg-white shadow-card">
        <Table>
          <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Town</TableHead><TableHead>Type</TableHead><TableHead>Live listings</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
          <TableBody>
            {rows.map(({ i, listings }) => (
              <TableRow key={i.id}>
                <TableCell><Link href={`/admin/institutions/${i.id}`} className="font-semibold text-brand-blue hover:underline">{i.name}</Link>{i.shortName && <span className="ml-1 text-xs text-muted-foreground">({i.shortName})</span>}</TableCell>
                <TableCell>{i.town}, {i.province}</TableCell>
                <TableCell className="capitalize">{i.type}</TableCell>
                <TableCell>{listings}</TableCell>
                <TableCell><Badge variant={i.isActive ? "default" : "gray"}>{i.isActive ? "Active" : "Inactive"}</Badge></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
