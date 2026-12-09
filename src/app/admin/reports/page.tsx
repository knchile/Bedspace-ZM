import Link from "next/link";
import { desc, eq, inArray } from "drizzle-orm";
import { Flag } from "lucide-react";
import { db } from "@/db";
import { properties, reports, reviews, users } from "@/db/schema";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState } from "@/components/common/empty-state";
import { Badge } from "@/components/ui/badge";
import { TabLinks } from "@/components/ui/tabs-links";
import { NoteAction } from "@/components/admin/note-action";
import { resolveReportAction, setReviewStatusAction } from "@/server/actions/admin";
import { ActionButton } from "@/components/forms/action-button";
import { REPORT_REASONS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";

export default async function AdminReports({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const t = (await searchParams).tab;
  const tab = t === "closed" ? "closed" : t === "reviews" ? "reviews" : "open";
  const tabs = <div className="mb-5"><TabLinks active={tab} tabs={[{ key: "open", href: "?tab=open", label: "Open" }, { key: "closed", href: "?tab=closed", label: "Closed" }, { key: "reviews", href: "?tab=reviews", label: "Reviews" }]} /></div>;
  if (tab === "reviews") {
    const revs = await db
      .select({ v: reviews, title: properties.title, slug: properties.slug, student: users.name })
      .from(reviews)
      .innerJoin(properties, eq(properties.id, reviews.propertyId))
      .innerJoin(users, eq(users.id, reviews.studentId))
      .orderBy(desc(reviews.createdAt))
      .limit(200);
    return (
      <>
        <PageHeader title="Reports & reviews" description="Hide reviews that are abusive, off-topic or contain personal information." />
        {tabs}
        {revs.length ? (
          <div className="grid gap-3">
            {revs.map(({ v, title, slug, student }) => (
              <div key={v.id} className="rounded-2xl border bg-white p-4 shadow-card">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div><Link href={`/property/${slug}`} className="font-semibold text-brand-blue hover:underline">{title}</Link><p className="text-xs text-muted-foreground">{"★".repeat(v.rating)}{"☆".repeat(5 - v.rating)} · {student} · {formatDate(v.createdAt)}</p></div>
                  <Badge variant={v.status === "published" ? "default" : "gray"} className="capitalize">{v.status}</Badge>
                </div>
                {v.comment && <p className="mt-2 text-sm">{v.comment}</p>}
                <div className="mt-3">
                  {v.status === "published"
                    ? <ActionButton action={setReviewStatusAction.bind(null, v.id, "hidden")} size="sm" variant="outline">Hide review</ActionButton>
                    : <ActionButton action={setReviewStatusAction.bind(null, v.id, "published")} size="sm" variant="outline">Publish review</ActionButton>}
                </div>
              </div>
            ))}
          </div>
        ) : <EmptyState icon={Flag} title="No reviews yet" />}
      </>
    );
  }
  const rows = await db
    .select({ r: reports, title: properties.title, pid: properties.id, reporter: users.name })
    .from(reports)
    .innerJoin(properties, eq(properties.id, reports.propertyId))
    .leftJoin(users, eq(users.id, reports.reporterId))
    .where(inArray(reports.status, tab === "open" ? ["open", "reviewing"] : ["resolved", "dismissed"]))
    .orderBy(desc(reports.createdAt))
    .limit(200);
  return (
    <>
      <PageHeader title="Reported properties" description="Investigate reports. Suspend listings or accounts from their detail pages when needed." />
      {tabs}
      {rows.length ? (
        <div className="grid gap-3">
          {rows.map(({ r, title, pid, reporter }) => (
            <div key={r.id} className="rounded-2xl border bg-white p-4 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div><Link href={`/admin/properties/${pid}`} className="font-semibold text-brand-blue hover:underline">{title}</Link><p className="text-xs text-muted-foreground">{formatDate(r.createdAt, true)} · by {reporter ?? "anonymous visitor"}</p></div>
                <div className="flex gap-2"><Badge variant="red">{REPORT_REASONS[r.reason as keyof typeof REPORT_REASONS] ?? r.reason}</Badge><Badge variant="gray" className="capitalize">{r.status}</Badge></div>
              </div>
              <p className="mt-2 text-sm">{r.details}</p>
              {r.resolutionNotes && <p className="mt-2 text-xs text-muted-foreground">Resolution: {r.resolutionNotes}</p>}
              {tab === "open" && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {r.status === "open" && <NoteAction action={resolveReportAction.bind(null, r.id, "reviewing")} label="Mark reviewing" variant="outline" title="Mark as reviewing" noteLabel="Note (optional)" />}
                  <NoteAction action={resolveReportAction.bind(null, r.id, "resolved")} label="Resolve" title="Resolve report" noteLabel="What action was taken?" required />
                  <NoteAction action={resolveReportAction.bind(null, r.id, "dismissed")} label="Dismiss" variant="ghost" title="Dismiss report" required />
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <EmptyState icon={Flag} title="No reports" description="Reported listings will appear here." />
      )}
    </>
  );
}
