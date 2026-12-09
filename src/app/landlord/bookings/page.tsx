import { and, eq } from "drizzle-orm";
import { CalendarCheck, Phone } from "lucide-react";
import { bookings } from "@/db/schema";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState } from "@/components/common/empty-state";
import { BookingStatusBadge } from "@/components/common/status-badge";
import { TabLinks } from "@/components/ui/tabs-links";
import { LandlordBookingActions } from "@/components/bookings/landlord-booking-actions";
import { requireRole } from "@/server/session";
import { listBookings } from "@/server/queries/dashboard";
import { formatDate } from "@/lib/utils";

const STATUSES = ["all", "pending", "accepted", "awaiting_payment", "confirmed", "rejected", "cancelled"] as const;

export default async function LandlordBookings({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const me = await requireRole("landlord");
  const s = (await searchParams).status;
  const status = STATUSES.includes(s as never) ? (s as (typeof STATUSES)[number]) : "all";
  const rows = await listBookings(status === "all" ? eq(bookings.landlordId, me.id) : and(eq(bookings.landlordId, me.id), eq(bookings.status, status))!);
  return (
    <>
      <PageHeader title="Booking requests" description="Accept or reject requests. Accepting reserves one room automatically, so you can't double-book." />
      <div className="mb-5"><TabLinks active={status} tabs={STATUSES.map((k) => ({ key: k, href: `?status=${k}`, label: k === "all" ? "All" : k === "awaiting_payment" ? "Awaiting payment" : k[0]!.toUpperCase() + k.slice(1) }))} /></div>
      {rows.length ? (
        <div className="grid gap-3">
          {rows.map((r) => (
            <div key={r.b.id} className="rounded-2xl border bg-white p-4 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold">{r.studentName}</p>
                  <p className="truncate text-sm text-muted-foreground">{r.title}</p>
                </div>
                <BookingStatusBadge status={r.b.status} />
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                <div><dt className="text-xs text-muted-foreground">Move in</dt><dd className="font-medium">{formatDate(r.b.moveInDate)}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Duration</dt><dd className="font-medium">{r.b.durationMonths} months</dd></div>
                <div><dt className="text-xs text-muted-foreground">Requested</dt><dd className="font-medium">{formatDate(r.b.createdAt)}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Reference</dt><dd className="font-mono text-xs">{r.b.reference}</dd></div>
              </dl>
              {r.b.message && <p className="mt-3 rounded-xl bg-surface p-3 text-sm">“{r.b.message}”</p>}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                {["accepted", "awaiting_payment", "confirmed"].includes(r.b.status) && r.studentPhone ? (
                  <a href={`tel:+${r.studentPhone}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue"><Phone className="size-4" /> +{r.studentPhone}</a>
                ) : <span className="text-xs text-muted-foreground">{r.availableRooms} room(s) currently free</span>}
                <LandlordBookingActions bookingId={r.b.id} status={r.b.status} roomsLeft={r.availableRooms} />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState icon={CalendarCheck} title="No booking requests" description="Booking requests from students will appear here." />
      )}
    </>
  );
}
