import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { properties } from "@/db/schema";
import { PageHeader } from "@/components/common/page-header";
import { PaymentModeBanner } from "@/components/common/test-mode-banner";
import { ActionButton } from "@/components/forms/action-button";
import { requireRole } from "@/server/session";
import { getActiveCharge } from "@/server/settings";
import { paymentsAvailability } from "@/server/payments/provider";
import { startPropertyPaymentAction } from "@/server/actions/payments";
import { CHARGE_CODES } from "@/lib/constants";
import { formatKwacha } from "@/lib/utils";

export default async function PayListing({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ type?: string }> }) {
  const me = await requireRole("landlord");
  const { id } = await params;
  const type = (await searchParams).type === "featured" ? "featured" : "listing";
  if (!z.uuid().safeParse(id).success) notFound();
  const [p] = await db.select().from(properties).where(and(eq(properties.id, id), eq(properties.landlordId, me.id)));
  if (!p) notFound();
  const charge = await getActiveCharge(type === "listing" ? CHARGE_CODES.listing : CHARGE_CODES.featured);
  const avail = paymentsAvailability();
  return (
    <div className="max-w-xl">
      <PageHeader title={type === "listing" ? "Listing fee" : "Feature your listing"} description={p.title} />
      <div className="grid gap-4 rounded-2xl border bg-white p-6 shadow-card">
        <PaymentModeBanner />
        {charge ? (
          <>
            <p className="text-sm text-muted-foreground">{charge.description}</p>
            <p className="text-3xl font-extrabold">{formatKwacha(charge.amount, { decimals: true })}</p>
            {avail.available ? (
              <ActionButton action={startPropertyPaymentAction.bind(null, p.id, type)} size="lg">Continue to payment</ActionButton>
            ) : (
              <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Online payments are not available yet. Please check back soon.</p>
            )}
          </>
        ) : (
          <p className="text-sm">No fee currently applies. You can submit your listing for free.</p>
        )}
      </div>
    </div>
  );
}
