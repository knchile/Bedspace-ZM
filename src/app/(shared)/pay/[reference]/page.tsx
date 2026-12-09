import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { CheckCircle2, Clock, ShieldCheck, XCircle } from "lucide-react";
import { db } from "@/db";
import { payments } from "@/db/schema";
import { PaymentModeBanner } from "@/components/common/test-mode-banner";
import { PaymentStatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/server/session";
import { paymentsAvailability } from "@/server/payments/provider";
import { PAYMENT_PURPOSE_LABELS } from "@/lib/constants";
import { formatDate, formatKwacha } from "@/lib/utils";
import { PayForm, StatusPoller, MockControls } from "./pay-client";

export const dynamic = "force-dynamic";

export default async function PayPage({ params }: { params: Promise<{ reference: string }> }) {
  const me = await requireRole();
  const { reference } = await params;
  if (!/^BSZ-[A-Z]{3}-[A-Z0-9]{10}$/.test(reference)) notFound();
  const [p] = await db.select().from(payments).where(and(eq(payments.reference, reference), eq(payments.userId, me.id))).limit(1);
  if (!p) notFound();
  const avail = paymentsAvailability();
  const back = p.purpose === "booking_fee" && p.bookingId ? `/student/bookings/${p.bookingId}` : p.propertyId ? `/landlord/properties/${p.propertyId}/edit?step=manage` : "/dashboard";
  const expired = p.status === "pending" && p.expiresAt && p.expiresAt < new Date();

  return (
    <div className="mx-auto max-w-lg">
      <div className="rounded-3xl border bg-white p-5 shadow-card sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{PAYMENT_PURPOSE_LABELS[p.purpose]}</p>
            <h1 className="mt-1 text-lg font-bold">{p.description}</h1>
          </div>
          <PaymentStatusBadge status={p.status} />
        </div>
        <p className="mt-4 text-4xl font-extrabold">{formatKwacha(p.amount, { decimals: true })}</p>
        <p className="mt-1 font-mono text-xs text-muted-foreground">Ref: {p.reference}</p>
        <div className="mt-5"><PaymentModeBanner /></div>

        {p.status === "successful" && (
          <div className="mt-6 rounded-2xl bg-brand-green-50 p-5 text-center">
            <CheckCircle2 className="mx-auto size-12 text-brand-green" />
            <p className="mt-2 text-lg font-bold">Payment confirmed</p>
            <p className="text-sm text-muted-foreground">Verified with the payment provider on {formatDate(p.verifiedAt, true)}.</p>
            <Button asChild className="mt-4"><Link href={back}>Continue</Link></Button>
          </div>
        )}

        {p.status === "processing" && (
          <div className="mt-6 rounded-2xl bg-brand-orange-50 p-5 text-center">
            <Clock className="mx-auto size-10 animate-pulse text-brand-orange" />
            <p className="mt-2 font-semibold">Waiting for confirmation</p>
            <p className="text-sm text-muted-foreground">Approve the prompt on your phone ({p.payerPhone ? `+${p.payerPhone}` : "mobile money"}). This page updates automatically once the provider confirms — please don&apos;t pay twice.</p>
            <StatusPoller reference={p.reference} />
            {avail.provider === "mock" && p.provider === "mock" && <MockControls reference={p.reference} />}
          </div>
        )}

        {(p.status === "failed" || p.status === "cancelled" || p.status === "expired" || expired) && (
          <div className="mt-6 rounded-2xl bg-red-50 p-4 text-sm text-red-800">
            <p className="flex items-center gap-2 font-semibold"><XCircle className="size-5" /> {expired ? "This payment has expired" : `Payment ${p.status}`}</p>
            {p.failureReason && <p className="mt-1">{p.failureReason}</p>}
          </div>
        )}

        {(p.status === "pending" || p.status === "failed") && !expired && (
          avail.available && avail.provider === p.provider ? (
            <PayForm reference={p.reference} defaultPhone={me.phone ? `0${me.phone.slice(3)}` : ""} card={avail.supportsCard} retry={p.status === "failed"} />
          ) : (
            <p className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Online payments are not available right now. Your request is saved — please try again later.</p>
          )
        )}

        <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-muted-foreground"><ShieldCheck className="size-4 text-brand-green" /> Payments are processed by Lipila. BedSpaceZM never stores your PIN or card details.</p>
      </div>
      <p className="mt-4 text-center text-sm"><Link href={back} className="font-medium text-brand-blue hover:underline">Back</Link></p>
    </div>
  );
}
