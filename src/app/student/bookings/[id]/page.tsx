import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { ArrowLeft, Check, Clock } from "lucide-react";
import { db } from "@/db";
import { bookings, payments, users, landlordProfiles } from "@/db/schema";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/common/status-badge";
import { ActionButton } from "@/components/forms/action-button";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/server/session";
import { listBookings } from "@/server/queries/dashboard";
import { cancelBookingAction, confirmBookingAction } from "@/server/actions/bookings";
import { paymentsAvailability } from "@/server/payments/provider";
import { cn, formatDate, formatKwacha, whatsappLink } from "@/lib/utils";

const STEPS = [
  { key: "pending", label: "Request sent" },
  { key: "accepted", label: "Accepted by landlord" },
  { key: "awaiting_payment", label: "Booking fee" },
  { key: "confirmed", label: "Confirmed" },
] as const;

export default async function StudentBooking({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireRole("student");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [row] = await listBookings(and(eq(bookings.id, id), eq(bookings.studentId, me.id))!);
  if (!row) notFound();
  const b = row.b;
  const [landlord] = await db.select({ name: users.name, phone: users.phone, whatsapp: landlordProfiles.whatsapp }).from(users).leftJoin(landlordProfiles, eq(landlordProfiles.userId, users.id)).where(eq(users.id, b.landlordId));
  const pays = await db.select().from(payments).where(eq(payments.bookingId, b.id)).orderBy(desc(payments.createdAt));
  const fee = b.bookingFee && b.bookingFee > 0 ? b.bookingFee : null;
  const steps = fee ? STEPS : STEPS.filter((s) => s.key !== "awaiting_payment");
  const order = ["pending", "accepted", "awaiting_payment", "confirmed"];
  const cur = order.indexOf(b.status);
  const ended = b.status === "rejected" || b.status === "cancelled";
  const payAvail = paymentsAvailability();
  const showContact = ["accepted", "awaiting_payment", "confirmed"].includes(b.status);

  return (
    <>
      <Link href="/student/bookings" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> All bookings</Link>
      <div className="rounded-2xl border bg-white p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-xs text-muted-foreground">{b.reference}</p>
            <h1 className="mt-1 text-xl font-bold"><Link href={`/property/${row.slug}`} className="hover:underline">{row.title}</Link></h1>
            <p className="mt-1 text-sm text-muted-foreground">{row.town} · {formatKwacha(row.priceMonthly)}/month</p>
          </div>
          <BookingStatusBadge status={b.status} />
        </div>

        {!ended && (
          <ol className="mt-6 grid gap-3 sm:grid-cols-4">
            {steps.map((s) => {
              const idx = order.indexOf(s.key);
              const done = cur > idx || b.status === "confirmed";
              const active = order[cur] === s.key && b.status !== "confirmed";
              return (
                <li key={s.key} className={cn("flex items-center gap-2 rounded-xl border p-3 text-sm", done ? "border-brand-green/30 bg-brand-green-50" : active ? "border-brand-orange/40 bg-brand-orange-50" : "")}>
                  <span className={cn("flex size-6 items-center justify-center rounded-full", done ? "bg-brand-green text-white" : active ? "bg-brand-orange text-white" : "bg-surface text-muted-foreground")}>
                    {done ? <Check className="size-4" /> : <Clock className="size-3.5" />}
                  </span>
                  {s.label}
                </li>
              );
            })}
          </ol>
        )}

        <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-3">
          <div><dt className="text-muted-foreground">Move-in date</dt><dd className="font-semibold">{formatDate(b.moveInDate)}</dd></div>
          <div><dt className="text-muted-foreground">Duration</dt><dd className="font-semibold">{b.durationMonths} month{b.durationMonths > 1 ? "s" : ""}</dd></div>
          <div><dt className="text-muted-foreground">Requested</dt><dd className="font-semibold">{formatDate(b.createdAt, true)}</dd></div>
          {fee && <div><dt className="text-muted-foreground">BedSpaceZM booking fee</dt><dd className="font-semibold">{formatKwacha(fee, { decimals: true })}</dd></div>}
          {b.paymentDueAt && ["accepted", "awaiting_payment"].includes(b.status) && <div><dt className="text-muted-foreground">Confirm before</dt><dd className="font-semibold text-brand-orange-dark">{formatDate(b.paymentDueAt, true)}</dd></div>}
        </dl>
        {b.message && <p className="mt-4 rounded-xl bg-surface p-3 text-sm"><span className="font-semibold">Your note:</span> {b.message}</p>}
        {b.landlordNote && <p className="mt-3 rounded-xl bg-brand-blue-50 p-3 text-sm"><span className="font-semibold">Landlord:</span> {b.landlordNote}</p>}

        <div className="mt-6 flex flex-wrap gap-2">
          {b.status === "accepted" && (
            <ActionButton action={confirmBookingAction.bind(null, b.id)} size="lg">
              {fee ? `Confirm & pay ${formatKwacha(fee)}` : "Confirm booking"}
            </ActionButton>
          )}
          {b.status === "awaiting_payment" && <ActionButton action={confirmBookingAction.bind(null, b.id)} size="lg">Pay booking fee</ActionButton>}
          {["pending", "accepted", "awaiting_payment", "confirmed"].includes(b.status) && (
            <ActionButton action={cancelBookingAction.bind(null, b.id)} variant="outline" size="lg" confirm="Cancel this booking? Any reserved room will be released.">Cancel booking</ActionButton>
          )}
        </div>
        {fee && b.status === "accepted" && !payAvail.available && <p className="mt-3 text-sm text-amber-700">Online payments are temporarily unavailable. Please try again later.</p>}
      </div>

      {showContact && landlord && (
        <div className="mt-4 rounded-2xl border bg-white p-5 shadow-card">
          <h2 className="font-semibold">Landlord contact</h2>
          <p className="mt-1 text-sm text-muted-foreground">{landlord.name} · Arrange your viewing, move-in and rent payment directly with the landlord.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {(landlord.whatsapp ?? landlord.phone) && <Button asChild variant="secondary"><a href={whatsappLink(landlord.whatsapp ?? landlord.phone!, `Hello, about my booking ${b.reference} on BedSpaceZM`)} target="_blank" rel="noopener noreferrer">WhatsApp</a></Button>}
            {landlord.phone && <Button asChild variant="secondary"><a href={`tel:+${landlord.phone}`}>Call</a></Button>}
          </div>
        </div>
      )}

      {pays.length > 0 && (
        <div className="mt-4 rounded-2xl border bg-white p-5 shadow-card">
          <h2 className="mb-3 font-semibold">Payments</h2>
          <ul className="divide-y text-sm">
            {pays.map((p) => (
              <li key={p.id} className="flex items-center justify-between py-2.5">
                <Link href={`/pay/${p.reference}`} className="font-mono text-xs text-brand-blue hover:underline">{p.reference}</Link>
                <span className="flex items-center gap-3">{formatKwacha(p.amount, { decimals: true })}<PaymentStatusBadge status={p.status} /></span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
