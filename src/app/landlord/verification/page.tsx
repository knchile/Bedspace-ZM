import { and, desc, eq, isNull } from "drizzle-orm";
import { BadgeCheck, Clock, ShieldAlert } from "lucide-react";
import { db } from "@/db";
import { landlordProfiles, landlordVerifications, verificationDocuments } from "@/db/schema";
import { PageHeader } from "@/components/common/page-header";
import { VerificationBadge } from "@/components/common/status-badge";
import { VerificationForm } from "@/components/landlord/verification-form";
import { requireRole } from "@/server/session";
import { formatDate } from "@/lib/utils";

export default async function VerificationPage() {
  const me = await requireRole("landlord");
  const [[profile], history, loose] = await Promise.all([
    db.select().from(landlordProfiles).where(eq(landlordProfiles.userId, me.id)),
    db.select().from(landlordVerifications).where(eq(landlordVerifications.landlordId, me.id)).orderBy(desc(landlordVerifications.createdAt)).limit(5),
    db.select({ id: verificationDocuments.id, docType: verificationDocuments.docType, fileName: verificationDocuments.fileName }).from(verificationDocuments).where(and(eq(verificationDocuments.ownerId, me.id), isNull(verificationDocuments.verificationId), isNull(verificationDocuments.propertyId))),
  ]);
  const status = profile?.verificationStatus ?? "unverified";
  const last = history[0];
  return (
    <div className="max-w-3xl">
      <PageHeader title="Landlord verification" description="Verified landlords earn a trust badge on every listing." actions={<VerificationBadge status={status} />} />
      {status === "verified" && (
        <div className="flex items-start gap-3 rounded-2xl border border-brand-green/30 bg-brand-green-50 p-5"><BadgeCheck className="size-7 text-brand-green" /><div><p className="font-semibold">You&apos;re verified</p><p className="text-sm text-muted-foreground">Verified on {formatDate(profile?.verifiedAt)}. Your listings display the Verified landlord badge.</p></div></div>
      )}
      {status === "pending" && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5"><Clock className="size-7 text-amber-600" /><div><p className="font-semibold">Under review</p><p className="text-sm text-muted-foreground">Submitted {formatDate(last?.createdAt, true)}. An administrator will review your documents, usually within 2 working days.</p></div></div>
      )}
      {(status === "unverified" || status === "rejected") && (
        <>
          {status === "rejected" && last?.reviewNotes && (
            <div className="mb-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-5"><ShieldAlert className="size-7 text-red-600" /><div><p className="font-semibold">Previous application not approved</p><p className="text-sm">Reason: {last.reviewNotes}</p><p className="mt-1 text-sm text-muted-foreground">Please correct the issue and resubmit.</p></div></div>
          )}
          <div className="mb-5 rounded-2xl border bg-white p-5 text-sm shadow-card">
            <p className="font-semibold">What you&apos;ll need</p>
            <ul className="mt-2 grid gap-1 text-muted-foreground">
              <li>• Your NRC or passport</li>
              <li>• Proof of ownership (title deed) or authority to rent (lease, letter from owner) — a recent utility bill can support this</li>
              <li>• The location of your property</li>
            </ul>
          </div>
          <VerificationForm defaults={{ fullName: me.name, phone: me.phone ? `0${me.phone.slice(3)}` : "" }} existingDocs={loose} />
        </>
      )}
    </div>
  );
}
