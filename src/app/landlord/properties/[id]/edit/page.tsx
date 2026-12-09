import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { ArrowLeft, Eye, Sparkles } from "lucide-react";
import { db } from "@/db";
import { bookings, properties, propertyAmenities, propertyImages } from "@/db/schema";
import { PageHeader } from "@/components/common/page-header";
import { PropertyStatusBadge } from "@/components/common/status-badge";
import { TabLinks } from "@/components/ui/tabs-links";
import { Button } from "@/components/ui/button";
import { PropertyForm } from "@/components/landlord/property-form";
import { PhotoManager } from "@/components/landlord/photo-manager";
import { AvailabilityForm } from "@/components/landlord/availability-form";
import { ActionButton } from "@/components/forms/action-button";
import { activeInstitutions, allAmenities } from "@/server/queries/properties";
import { archivePropertyAction, deletePropertyAction, submitForReviewAction, updatePropertyAction } from "@/server/actions/properties";
import { startPropertyPaymentAction } from "@/server/actions/payments";
import { requireRole } from "@/server/session";
import { getActiveCharge } from "@/server/settings";
import { CHARGE_CODES } from "@/lib/constants";
import { formatDate, formatKwacha } from "@/lib/utils";

export default async function EditProperty({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ step?: string }> }) {
  const me = await requireRole("landlord");
  const { id } = await params;
  const { step = "details" } = await searchParams;
  if (!z.uuid().safeParse(id).success) notFound();
  const [p] = await db.select().from(properties).where(and(eq(properties.id, id), eq(properties.landlordId, me.id)));
  if (!p) notFound();
  const [imgs, ams, insts, allAms, listingFee, featuredFee, [held]] = await Promise.all([
    db.select({ id: propertyImages.id, url: propertyImages.url }).from(propertyImages).where(eq(propertyImages.propertyId, p.id)).orderBy(asc(propertyImages.sortOrder), asc(propertyImages.createdAt)),
    db.select({ id: propertyAmenities.amenityId }).from(propertyAmenities).where(eq(propertyAmenities.propertyId, p.id)),
    activeInstitutions(),
    allAmenities(),
    getActiveCharge(CHARGE_CODES.listing),
    getActiveCharge(CHARGE_CODES.featured),
    db.select({ n: sql<number>`count(*)::int` }).from(bookings).where(and(eq(bookings.propertyId, p.id), inArray(bookings.status, ["accepted", "awaiting_payment"]))),
  ]);
  const tabs = [
    { key: "details", label: "Details", href: `?step=details` },
    { key: "photos", label: "Photos", href: `?step=photos`, count: imgs.length },
    { key: "manage", label: "Availability & status", href: `?step=manage` },
  ];
  const canSubmit = ["draft", "rejected", "archived"].includes(p.status);
  const featured = p.featuredUntil && p.featuredUntil > new Date();

  return (
    <>
      <Link href="/landlord/properties" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> My properties</Link>
      <PageHeader title={p.title} description={`${p.area}, ${p.town}`} actions={<><PropertyStatusBadge status={p.status} /><Button asChild size="sm" variant="outline"><Link href={`/property/${p.slug}`}><Eye /> Preview</Link></Button></>} />

      {p.status === "rejected" && p.rejectionReason && <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"><strong>Changes requested:</strong> {p.rejectionReason}</div>}
      {p.status === "suspended" && <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"><strong>Suspended:</strong> {p.rejectionReason ?? "Contact support."}</div>}
      {canSubmit && (
        <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-brand-green/30 bg-brand-green-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm">
            <strong>Ready to go live?</strong> {imgs.length === 0 ? "Add at least one photo first. " : ""}
            {listingFee && !p.listingFeePaid ? `A one-off listing fee of ${formatKwacha(listingFee.amount)} applies. ` : ""}Listings are reviewed by our team before publishing.
          </p>
          <ActionButton action={submitForReviewAction.bind(null, p.id)} disabled={imgs.length === 0}>{listingFee && !p.listingFeePaid ? `Pay ${formatKwacha(listingFee.amount)} & submit` : "Submit for review"}</ActionButton>
        </div>
      )}
      {p.status === "pending_review" && <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Your listing is being reviewed. You&apos;ll get a notification once it&apos;s approved.</div>}

      <div className="mb-5"><TabLinks tabs={tabs} active={step} /></div>

      {step === "photos" ? (
        <div className="rounded-2xl border bg-white p-5 shadow-card sm:p-6"><PhotoManager propertyId={p.id} images={imgs} /></div>
      ) : step === "manage" ? (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border bg-white p-5 shadow-card sm:p-6">
            <h2 className="text-lg font-semibold">Quick update</h2>
            <p className="mb-4 text-sm text-muted-foreground">Keep rooms and price up to date. Changes go live immediately.</p>
            <AvailabilityForm propertyId={p.id} availableRooms={p.availableRooms} totalRooms={p.totalRooms} priceMonthly={p.priceMonthly} />
            {held!.n > 0 && <p className="mt-3 text-xs text-muted-foreground">{held!.n} room{held!.n > 1 ? "s are" : " is"} currently reserved for accepted bookings (already deducted).</p>}
          </div>
          <div className="grid gap-5">
            <div className="rounded-2xl border bg-white p-5 shadow-card sm:p-6">
              <h2 className="flex items-center gap-2 text-lg font-semibold"><Sparkles className="size-5 text-brand-orange" /> Featured listing</h2>
              {featured ? (
                <p className="mt-2 text-sm">Featured until <strong>{formatDate(p.featuredUntil)}</strong>.</p>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">Appear on the homepage and at the top of search results.</p>
              )}
              {featuredFee && p.status === "published" ? (
                <ActionButton action={startPropertyPaymentAction.bind(null, p.id, "featured")} variant="orange" className="mt-4">
                  {featured ? "Extend" : "Feature"} for {featuredFee.durationDays ?? 30} days – {formatKwacha(featuredFee.amount)}
                </ActionButton>
              ) : (
                <p className="mt-3 text-xs text-muted-foreground">{p.status !== "published" ? "Available once your listing is published." : "Featured listings are not available for purchase right now."}</p>
              )}
            </div>
            <div className="rounded-2xl border bg-white p-5 shadow-card sm:p-6">
              <h2 className="text-lg font-semibold">Listing status</h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {p.status === "published" && <ActionButton action={archivePropertyAction.bind(null, p.id)} variant="outline" confirm="Unpublish this listing? Students will no longer see it.">Unpublish</ActionButton>}
                <ActionButton action={deletePropertyAction.bind(null, p.id)} variant="destructive" confirm="Permanently delete this property and its photos?">Delete property</ActionButton>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <PropertyForm
          action={updatePropertyAction.bind(null, p.id)}
          defaults={{ ...p, amenityIds: ams.map((a) => a.id) }}
          institutions={insts.map((i) => ({ id: i.id, label: i.shortName ? `${i.shortName} – ${i.name}` : i.name }))}
          amenities={allAms}
          submitLabel="Save changes"
        />
      )}
    </>
  );
}
