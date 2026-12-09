import Link from "next/link";
import { eq } from "drizzle-orm";
import { CalendarCheck } from "lucide-react";
import { bookings } from "@/db/schema";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState } from "@/components/common/empty-state";
import { BookingStatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/server/session";
import { listBookings } from "@/server/queries/dashboard";
import { formatDate, formatKwacha } from "@/lib/utils";

export default async function StudentBookings() {
  const me = await requireRole("student");
  const rows = await listBookings(eq(bookings.studentId, me.id));
  return (
    <>
      <PageHeader title="My bookings" description="Track the status of your booking requests." />
      {rows.length ? (
        <div className="grid gap-3">
          {rows.map((r) => (
            <Link key={r.b.id} href={`/student/bookings/${r.b.id}`} className="flex flex-col gap-3 rounded-2xl border bg-white p-4 shadow-card transition hover:shadow-card-hover sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="truncate font-semibold">{r.title}</p>
                <p className="text-sm text-muted-foreground">{r.town} · {formatKwacha(r.priceMonthly)}/month · Move in {formatDate(r.b.moveInDate)} · {r.b.durationMonths} mo</p>
                <p className="font-mono text-xs text-muted-foreground">{r.b.reference}</p>
              </div>
              <BookingStatusBadge status={r.b.status} />
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState icon={CalendarCheck} title="No bookings yet" description="Find a place you like and send a booking request." action={<Button asChild><Link href="/search">Find accommodation</Link></Button>} />
      )}
    </>
  );
}
