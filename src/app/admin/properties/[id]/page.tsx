import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { ArrowLeft, Eye } from "lucide-react";
import { db } from "@/db";
import { auditLogs, institutions, landlordProfiles, properties, propertyImages, reports, users } from "@/db/schema";
import { PageHeader } from "@/components/common/page-header";
import { PropertyStatusBadge, VerificationBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NoteAction } from "@/components/admin/note-action";
import { moderatePropertyAction, setFeaturedAction } from "@/server/actions/admin";
import { CATEGORIES } from "@/lib/constants";
import { formatDate, formatKwacha } from "@/lib/utils";

export default async function AdminProperty({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [row] = await db
    .select({ p: properties, u: users, lp: landlordProfiles, inst: institutions })
    .from(properties)
    .innerJoin(users, eq(users.id, properties.landlordId))
    .leftJoin(landlordProfiles, eq(landlordProfiles.userId, properties.landlordId))
    .leftJoin(institutions, eq(institutions.id, properties.institutionId))
    .where(eq(properties.id, id));
  if (!row) notFound();
  const { p, u, lp, inst } = row;
  const [imgs, reps, log] = await Promise.all([
    db.select().from(propertyImages).where(eq(propertyImages.propertyId, p.id)).orderBy(asc(propertyImages.sortOrder)),
    db.select().from(reports).where(eq(reports.propertyId, p.id)).orderBy(desc(reports.createdAt)),
    db.select().from(auditLogs).where(eq(auditLogs.entityId, p.id)).orderBy(desc(auditLogs.createdAt)).limit(10),
  ]);
  return (
    <>
      <Link href="/admin/properties" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Listings</Link>
      <PageHeader title={p.title} description={`${CATEGORIES[p.category].label} · ${p.area}, ${p.town}, ${p.province}`} actions={<><PropertyStatusBadge status={p.status} /><Button asChild size="sm" variant="outline"><Link href={`/property/${p.slug}`}><Eye /> View page</Link></Button></>} />
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="grid gap-5">
          <section className="rounded-2xl border bg-white p-5 shadow-card">
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {imgs.map((i) => <div key={i.id} className="relative aspect-[4/3] overflow-hidden rounded-lg bg-surface"><Image src={i.url} alt="" fill className="object-cover" sizes="200px" unoptimized={i.url.startsWith("/uploads/")} /></div>)}
              {!imgs.length && <p className="col-span-4 text-sm text-muted-foreground">No photos.</p>}
            </div>
            <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-3">
              <div><dt className="text-muted-foreground">Price</dt><dd className="font-semibold">{formatKwacha(p.priceMonthly)}/month</dd></div>
              <div><dt className="text-muted-foreground">Rooms</dt><dd className="font-semibold">{p.availableRooms}/{p.totalRooms} available</dd></div>
              <div><dt className="text-muted-foreground">Institution</dt><dd className="font-semibold">{inst?.name ?? "—"}{p.distanceKm != null ? ` (${p.distanceKm} km)` : ""}</dd></div>
              <div><dt className="text-muted-foreground">Listing fee paid</dt><dd className="font-semibold">{p.listingFeePaid ? "Yes" : "No"}</dd></div>
              <div><dt className="text-muted-foreground">Featured until</dt><dd className="font-semibold">{p.featuredUntil ? formatDate(p.featuredUntil) : "—"}</dd></div>
              <div><dt className="text-muted-foreground">Views</dt><dd className="font-semibold">{p.viewCount}</dd></div>
            </dl>
            <p className="mt-4 whitespace-pre-line text-sm">{p.description}</p>
            {p.address && <p className="mt-2 text-sm text-muted-foreground">Address: {p.address}</p>}
          </section>
          <section className="rounded-2xl border bg-white p-5 shadow-card">
            <h2 className="font-semibold">Reports ({reps.length})</h2>
            <ul className="mt-2 divide-y text-sm">{reps.length ? reps.map((r) => <li key={r.id} className="py-2"><span className="font-medium capitalize">{r.reason.replace("_", " ")}</span> · <span className="capitalize text-muted-foreground">{r.status}</span><p>{r.details}</p></li>) : <li className="py-2 text-muted-foreground">No reports.</li>}</ul>
          </section>
          <section className="rounded-2xl border bg-white p-5 shadow-card">
            <h2 className="font-semibold">Moderation history</h2>
            <ul className="mt-2 grid gap-1 text-sm text-muted-foreground">{log.length ? log.map((l) => <li key={l.id}>{formatDate(l.createdAt, true)} — {l.action}{(l.details as { reason?: string }).reason ? `: ${(l.details as { reason?: string }).reason}` : ""}</li>) : <li>None</li>}</ul>
          </section>
        </div>
        <aside className="grid content-start gap-4">
          <div className="rounded-2xl border bg-white p-5 shadow-card">
            <h2 className="font-semibold">Moderation</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {p.status === "pending_review" && <NoteAction action={moderatePropertyAction.bind(null, p.id, "approve")} label="Approve & publish" title="Approve listing" noteLabel="Note (optional)" />}
              {["pending_review", "published"].includes(p.status) && <NoteAction action={moderatePropertyAction.bind(null, p.id, "reject")} label="Reject" variant="outline" title="Reject listing" description="The landlord will see this reason and can edit & resubmit." required />}
              {p.status !== "suspended" && <NoteAction action={moderatePropertyAction.bind(null, p.id, "suspend")} label="Suspend" variant="destructive" title="Suspend listing" description="Hides the listing immediately." required />}
              {p.status === "suspended" && <NoteAction action={moderatePropertyAction.bind(null, p.id, "restore")} label="Restore" title="Restore listing" noteLabel="Note (optional)" />}
            </div>
            {p.rejectionReason && <p className="mt-3 text-xs text-muted-foreground">Last reason: {p.rejectionReason}</p>}
          </div>
          <div className="rounded-2xl border bg-white p-5 shadow-card">
            <h2 className="font-semibold">Complimentary featuring</h2>
            <NoteAction action={setFeaturedAction.bind(null, p.id)} label="Set featured period" variant="outline" title="Feature this listing" description="Use 0 days to remove. Logged in the audit log." noteLabel="Note (optional)" extra={<div className="grid gap-1.5"><Label htmlFor="days">Days</Label><Input id="days" name="days" type="number" min={0} max={365} defaultValue={30} /></div>} />
          </div>
          <div className="rounded-2xl border bg-white p-5 text-sm shadow-card">
            <h2 className="font-semibold">Landlord</h2>
            <p className="mt-2 font-medium">{u.name}</p>
            <p className="text-muted-foreground">{u.email} · +{u.phone}</p>
            <div className="mt-2"><VerificationBadge status={lp?.verificationStatus ?? "unverified"} /></div>
            <Link href={`/admin/users?q=${encodeURIComponent(u.email)}`} className="mt-3 inline-block font-semibold text-brand-blue">Manage account →</Link>
          </div>
        </aside>
      </div>
    </>
  );
}
