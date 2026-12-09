import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { ArrowLeft, ExternalLink, FileText } from "lucide-react";
import { db } from "@/db";
import { landlordVerifications, properties, users, verificationDocuments } from "@/db/schema";
import { PageHeader } from "@/components/common/page-header";
import { PropertyStatusBadge, VerificationBadge } from "@/components/common/status-badge";
import { NoteAction } from "@/components/admin/note-action";
import { reviewVerificationAction } from "@/server/actions/admin";
import { DOCUMENT_TYPE_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";

export default async function AdminVerification({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [row] = await db.select({ v: landlordVerifications, u: users }).from(landlordVerifications).innerJoin(users, eq(users.id, landlordVerifications.landlordId)).where(eq(landlordVerifications.id, id));
  if (!row) notFound();
  const { v, u } = row;
  const [docs, props, history] = await Promise.all([
    db.select().from(verificationDocuments).where(eq(verificationDocuments.verificationId, v.id)),
    db.select({ id: properties.id, title: properties.title, town: properties.town, area: properties.area, status: properties.status }).from(properties).where(eq(properties.landlordId, u.id)),
    db.select().from(landlordVerifications).where(eq(landlordVerifications.landlordId, u.id)).orderBy(desc(landlordVerifications.createdAt)),
  ]);
  return (
    <>
      <Link href="/admin/verifications" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Verifications</Link>
      <PageHeader title={v.fullName} description={`Submitted ${formatDate(v.createdAt, true)}`} actions={<VerificationBadge status={v.status} />} />
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="grid gap-5">
          <section className="rounded-2xl border bg-white p-5 shadow-card">
            <h2 className="font-semibold">Submitted details</h2>
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-muted-foreground">Full name</dt><dd className="font-medium">{v.fullName}</dd></div>
              <div><dt className="text-muted-foreground">Account name</dt><dd className="font-medium">{u.name}</dd></div>
              <div><dt className="text-muted-foreground">Phone</dt><dd className="font-medium">+{v.phone}</dd></div>
              <div><dt className="text-muted-foreground">Email</dt><dd className="font-medium">{u.email}</dd></div>
              <div><dt className="text-muted-foreground">ID type / number</dt><dd className="font-medium uppercase">{v.idType} · {v.idNumber}</dd></div>
              <div><dt className="text-muted-foreground">Joined</dt><dd className="font-medium">{formatDate(u.createdAt)}</dd></div>
              <div className="sm:col-span-2"><dt className="text-muted-foreground">Property location</dt><dd className="font-medium">{v.propertyLocation}</dd></div>
              {v.notes && <div className="sm:col-span-2"><dt className="text-muted-foreground">Landlord notes</dt><dd>{v.notes}</dd></div>}
            </dl>
          </section>
          <section className="rounded-2xl border bg-white p-5 shadow-card">
            <h2 className="font-semibold">Documents ({docs.length})</h2>
            <p className="text-xs text-muted-foreground">Opened through a secure, audited link. Never share these files.</p>
            <ul className="mt-3 grid gap-2">
              {docs.map((d) => (
                <li key={d.id}>
                  <a href={`/api/files/${d.id}`} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-3 rounded-xl border p-3 text-sm hover:bg-surface">
                    <span className="flex min-w-0 items-center gap-2"><FileText className="size-5 shrink-0 text-brand-blue" /><span className="min-w-0"><span className="block font-medium">{DOCUMENT_TYPE_LABELS[d.docType]}</span><span className="block truncate text-xs text-muted-foreground">{d.fileName} · {(d.sizeBytes / 1024).toFixed(0)} KB</span></span></span>
                    <ExternalLink className="size-4 shrink-0" />
                  </a>
                </li>
              ))}
            </ul>
          </section>
          <section className="rounded-2xl border bg-white p-5 shadow-card">
            <h2 className="font-semibold">Landlord&apos;s properties</h2>
            <ul className="mt-2 divide-y text-sm">
              {props.length ? props.map((p) => (
                <li key={p.id} className="flex items-center justify-between py-2"><Link href={`/admin/properties/${p.id}`} className="hover:underline">{p.title} <span className="text-muted-foreground">· {p.area}, {p.town}</span></Link><PropertyStatusBadge status={p.status} /></li>
              )) : <li className="py-2 text-muted-foreground">No properties yet.</li>}
            </ul>
          </section>
        </div>
        <aside className="grid content-start gap-4">
          {v.status === "pending" ? (
            <div className="rounded-2xl border bg-white p-5 shadow-card">
              <h2 className="font-semibold">Decision</h2>
              <ul className="mt-2 grid gap-1 text-xs text-muted-foreground">
                <li>✓ Name on ID matches the submitted name</li>
                <li>✓ ID is legible and not expired</li>
                <li>✓ Ownership/authority document matches the property location</li>
              </ul>
              <div className="mt-4 flex flex-wrap gap-2">
                <NoteAction action={reviewVerificationAction.bind(null, v.id, "approve")} label="Approve & verify" title="Approve verification" description="The landlord will receive the Verified badge on all listings." noteLabel="Internal note (optional)" />
                <NoteAction action={reviewVerificationAction.bind(null, v.id, "reject")} label="Reject" variant="destructive" title="Reject verification" description="The landlord will see your reason and can resubmit." required />
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border bg-white p-5 text-sm shadow-card">
              <p className="font-semibold capitalize">{v.status}</p>
              <p className="text-muted-foreground">Reviewed {formatDate(v.reviewedAt, true)}</p>
              {v.reviewNotes && <p className="mt-2">{v.reviewNotes}</p>}
            </div>
          )}
          <div className="rounded-2xl border bg-white p-5 text-sm shadow-card">
            <p className="font-semibold">History</p>
            <ul className="mt-2 grid gap-1 text-muted-foreground">{history.map((h) => <li key={h.id}>{formatDate(h.createdAt)} — {h.status}</li>)}</ul>
          </div>
        </aside>
      </div>
    </>
  );
}
