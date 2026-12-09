import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { ShieldCheck } from "lucide-react";
import { db } from "@/db";
import { landlordVerifications, users } from "@/db/schema";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState } from "@/components/common/empty-state";
import { VerificationBadge } from "@/components/common/status-badge";
import { TabLinks } from "@/components/ui/tabs-links";
import { formatDate } from "@/lib/utils";

const TABS = ["pending", "verified", "rejected"] as const;

export default async function AdminVerifications({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const s = (await searchParams).status;
  const status = TABS.includes(s as never) ? (s as (typeof TABS)[number]) : "pending";
  const rows = await db
    .select({ v: landlordVerifications, email: users.email })
    .from(landlordVerifications)
    .innerJoin(users, eq(users.id, landlordVerifications.landlordId))
    .where(eq(landlordVerifications.status, status))
    .orderBy(status === "pending" ? landlordVerifications.createdAt : desc(landlordVerifications.reviewedAt))
    .limit(200);
  return (
    <>
      <PageHeader title="Landlord verifications" description="Review identity and ownership documents. Only approve when documents are genuine and match." />
      <div className="mb-5"><TabLinks active={status} tabs={TABS.map((t) => ({ key: t, href: `?status=${t}`, label: t[0]!.toUpperCase() + t.slice(1) }))} /></div>
      {rows.length ? (
        <ul className="divide-y overflow-hidden rounded-2xl border bg-white shadow-card">
          {rows.map(({ v, email }) => (
            <li key={v.id}>
              <Link href={`/admin/verifications/${v.id}`} className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-surface/60">
                <span><span className="block font-semibold">{v.fullName}</span><span className="text-sm text-muted-foreground">{email} · {v.propertyLocation.slice(0, 60)}</span></span>
                <span className="flex items-center gap-3 text-xs text-muted-foreground">{formatDate(v.createdAt, true)}<VerificationBadge status={v.status} compact /></span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState icon={ShieldCheck} title={`No ${status} verifications`} />
      )}
    </>
  );
}
