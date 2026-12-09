import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db, type Tx } from "@/db";
import { bookings, payments } from "@/db/schema";
import { notify } from "./notifications";

/** Release a reserved room back to the property. Must run inside a transaction. */
export async function releaseRoom(tx: Tx, booking: { id: string; propertyId: string; roomReserved: boolean }) {
  if (!booking.roomReserved) return;
  await tx.execute(sql`update properties set available_rooms = least(total_rooms, available_rooms + 1) where id = ${booking.propertyId}`);
  await tx.update(bookings).set({ roomReserved: false }).where(eq(bookings.id, booking.id));
}

/** Expire accepted / awaiting-payment bookings whose window has passed and release their rooms. */
export async function expireOverdueBookings() {
  const overdue = await db
    .select()
    .from(bookings)
    .where(and(inArray(bookings.status, ["accepted", "awaiting_payment"]), sql`${bookings.paymentDueAt} < now()`))
    .limit(100);
  let expired = 0;
  for (const b of overdue) {
    await db.transaction(async (tx) => {
      await tx.execute(sql`select id from bookings where id = ${b.id} for update`);
      const [cur] = await tx.select().from(bookings).where(eq(bookings.id, b.id));
      if (!cur || !["accepted", "awaiting_payment"].includes(cur.status)) return;
      const [processing] = await tx.select({ id: payments.id }).from(payments).where(and(eq(payments.bookingId, b.id), eq(payments.status, "processing"))).limit(1);
      if (processing) return; // wait for the payment to resolve
      await releaseRoom(tx, cur);
      await tx.update(bookings).set({ status: "cancelled", cancelledAt: new Date() }).where(eq(bookings.id, b.id));
      await tx.update(payments).set({ status: "expired" }).where(and(eq(payments.bookingId, b.id), eq(payments.status, "pending")));
      await notify(
        [
          { userId: cur.studentId, type: "booking", title: "Booking expired", body: `Booking ${cur.reference} expired because it wasn't confirmed in time.`, link: `/student/bookings/${cur.id}` },
          { userId: cur.landlordId, type: "booking", title: "Booking expired", body: `Booking ${cur.reference} expired and the room was released.`, link: "/landlord/bookings" },
        ],
        tx,
      );
      expired++;
    });
  }
  return { expired };
}
