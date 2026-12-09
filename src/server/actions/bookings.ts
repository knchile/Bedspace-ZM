"use server";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db, type Tx } from "@/db";
import { bookings, payments, properties, users } from "@/db/schema";
import { CHARGE_CODES } from "@/lib/constants";
import { bookingRequestSchema, fieldErrors, formToObject, type ActionState } from "@/lib/validation";
import { randomCode, formatDate } from "@/lib/utils";
import { notify } from "../notifications";
import { rateLimit } from "../rate-limit";
import { getActiveCharge, getSettings } from "../settings";
import { assertRole, type SessionUser } from "../session";
import { createPendingPayment } from "../payments/service";
import { releaseRoom } from "../bookings";
import { PaymentsUnavailableError } from "../payments/types";

const ACTIVE = ["pending", "accepted", "awaiting_payment", "confirmed"] as const;

export async function requestBookingAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await assertRole("student");
  const rl = await rateLimit(`booking:${me.id}`, 10, 60 * 60);
  if (!rl.ok) return { ok: false, message: "Too many booking requests. Please try again later." };
  const parsed = bookingRequestSchema.safeParse(formToObject(fd));
  if (!parsed.success) return fieldErrors(parsed.error);
  const d = parsed.data;

  const [p] = await db.select().from(properties).where(eq(properties.id, d.propertyId)).limit(1);
  if (!p || p.status !== "published") return { ok: false, message: "This property is not available for booking." };
  if (p.availableRooms < 1) return { ok: false, message: "This property is fully booked at the moment." };

  const [dup] = await db
    .select({ id: bookings.id })
    .from(bookings)
    .where(and(eq(bookings.propertyId, p.id), eq(bookings.studentId, me.id), inArray(bookings.status, [...ACTIVE])))
    .limit(1);
  if (dup) return { ok: false, message: "You already have an active booking for this property.", redirectTo: `/student/bookings/${dup.id}` };

  let bookingId: string;
  try {
    const [b] = await db
      .insert(bookings)
      .values({
        reference: `BK-${randomCode(8)}`,
        propertyId: p.id,
        studentId: me.id,
        landlordId: p.landlordId,
        moveInDate: d.moveInDate,
        durationMonths: d.durationMonths,
        message: d.message,
        status: "pending",
      })
      .returning({ id: bookings.id, reference: bookings.reference });
    bookingId = b!.id;
    await notify({
      userId: p.landlordId,
      type: "booking",
      title: "New booking request",
      body: `${me.name} requested "${p.title}" from ${formatDate(d.moveInDate)} (${d.durationMonths} month${d.durationMonths > 1 ? "s" : ""}). Ref ${b!.reference}.`,
      link: `/landlord/bookings?status=pending`,
    });
  } catch (err) {
    if (String(err).includes("bookings_one_active_per_student")) return { ok: false, message: "You already have an active booking for this property." };
    throw err;
  }
  return { ok: true, message: "Booking request sent! The landlord will respond soon.", redirectTo: `/student/bookings/${bookingId}` };
}

async function loadForLandlord(me: SessionUser, bookingId: string, tx: Tx) {
  if (!z.uuid().safeParse(bookingId).success) return null;
  await tx.execute(sql`select id from bookings where id = ${bookingId} for update`);
  const [b] = await tx.select().from(bookings).where(and(eq(bookings.id, bookingId), eq(bookings.landlordId, me.id)));
  return b ?? null;
}

export async function acceptBookingAction(bookingId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const me = await assertRole("landlord");
  const note = String(fd.get("note") ?? "").trim().slice(0, 1000) || null;
  const settings = await getSettings();
  const fee = await getActiveCharge(CHARGE_CODES.booking);

  const result = await db.transaction(async (tx) => {
    const b = await loadForLandlord(me, bookingId, tx);
    if (!b) return { ok: false, message: "Booking not found." } as ActionState;
    if (b.status !== "pending") return { ok: false, message: `This booking is already ${b.status.replace("_", " ")}.` } as ActionState;
    // Atomic room reservation: prevents double-booking even under concurrent accepts.
    const reserved = await tx.execute(sql`
      update properties set available_rooms = available_rooms - 1
      where id = ${b.propertyId} and available_rooms > 0
      returning id
    `);
    if (!reserved.rows.length) return { ok: false, message: "No rooms are available. Update availability or reject this request." } as ActionState;
    await tx
      .update(bookings)
      .set({
        status: "accepted",
        roomReserved: true,
        landlordNote: note,
        acceptedAt: new Date(),
        bookingFee: fee ? fee.amount : null,
        paymentDueAt: new Date(Date.now() + settings.paymentWindowHours * 3600_000),
      })
      .where(eq(bookings.id, b.id));
    await notify(
      {
        userId: b.studentId,
        type: "booking",
        title: "Booking accepted 🎉",
        body: fee
          ? `Your request ${b.reference} was accepted. Confirm and pay the K${fee.amount} booking fee within ${settings.paymentWindowHours} hours to secure your room.`
          : `Your request ${b.reference} was accepted. Confirm within ${settings.paymentWindowHours} hours to secure your room.`,
        link: `/student/bookings/${b.id}`,
      },
      tx,
    );
    return { ok: true, message: "Booking accepted. A room has been reserved for this student." } as ActionState;
  });
  return result;
}

export async function rejectBookingAction(bookingId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const me = await assertRole("landlord");
  const note = String(fd.get("note") ?? "").trim().slice(0, 1000) || null;
  return db.transaction(async (tx) => {
    const b = await loadForLandlord(me, bookingId, tx);
    if (!b) return { ok: false, message: "Booking not found." };
    if (!["pending", "accepted"].includes(b.status)) return { ok: false, message: "This booking can no longer be rejected." };
    await releaseRoom(tx, b);
    await tx.update(bookings).set({ status: "rejected", landlordNote: note }).where(eq(bookings.id, b.id));
    await notify({ userId: b.studentId, type: "booking", title: "Booking request declined", body: `Your request ${b.reference} was declined.${note ? ` Note: ${note}` : ""}`, link: `/student/bookings/${b.id}` }, tx);
    return { ok: true, message: "Booking rejected." };
  });
}

/** Student confirms an accepted booking. If a booking fee applies, a payment is created first. */
export async function confirmBookingAction(bookingId: string): Promise<ActionState> {
  const me = await assertRole("student");
  if (!z.uuid().safeParse(bookingId).success) return { ok: false, message: "Invalid booking" };
  const [b] = await db.select().from(bookings).where(and(eq(bookings.id, bookingId), eq(bookings.studentId, me.id))).limit(1);
  if (!b) return { ok: false, message: "Booking not found." };

  if (b.status === "awaiting_payment") {
    try {
      const pay = await createPendingPayment({ userId: me.id, purpose: "booking_fee", bookingId: b.id });
      return { ok: true, redirectTo: `/pay/${pay.reference}` };
    } catch (err) {
      return { ok: false, message: err instanceof Error ? err.message : "Could not start payment." };
    }
  }
  if (b.status !== "accepted") return { ok: false, message: "Only accepted bookings can be confirmed." };
  if (b.paymentDueAt && b.paymentDueAt < new Date()) return { ok: false, message: "The confirmation window has passed. Please submit a new request." };

  if (b.bookingFee && b.bookingFee > 0) {
    await db.update(bookings).set({ status: "awaiting_payment" }).where(and(eq(bookings.id, b.id), eq(bookings.status, "accepted")));
    try {
      const pay = await createPendingPayment({ userId: me.id, purpose: "booking_fee", bookingId: b.id });
      return { ok: true, redirectTo: `/pay/${pay.reference}` };
    } catch (err) {
      // Roll back to accepted so the student can retry later.
      await db.update(bookings).set({ status: "accepted" }).where(eq(bookings.id, b.id));
      return { ok: false, message: err instanceof PaymentsUnavailableError ? err.message : err instanceof Error ? err.message : "Could not start payment." };
    }
  }

  const updated = await db
    .update(bookings)
    .set({ status: "confirmed", confirmedAt: new Date() })
    .where(and(eq(bookings.id, b.id), eq(bookings.status, "accepted")))
    .returning();
  if (!updated.length) return { ok: false, message: "Booking could not be confirmed." };
  await notify([
    { userId: b.landlordId, type: "booking", title: "Booking confirmed", body: `${me.name} confirmed booking ${b.reference}.`, link: "/landlord/bookings?status=confirmed" },
    { userId: me.id, type: "booking", title: "Booking confirmed", body: `Your booking ${b.reference} is confirmed. Arrange move-in with your landlord.`, link: `/student/bookings/${b.id}` },
  ]);
  return { ok: true, message: "Booking confirmed!" };
}

export async function cancelBookingAction(bookingId: string): Promise<ActionState> {
  const me = await assertRole("student", "landlord", "admin");
  if (!z.uuid().safeParse(bookingId).success) return { ok: false, message: "Invalid booking" };
  return db.transaction(async (tx) => {
    await tx.execute(sql`select id from bookings where id = ${bookingId} for update`);
    const [b] = await tx.select().from(bookings).where(eq(bookings.id, bookingId));
    if (!b) return { ok: false, message: "Booking not found." };
    const isStudent = me.role === "student" && b.studentId === me.id;
    const isLandlord = me.role === "landlord" && b.landlordId === me.id;
    const isAdmin = me.role === "admin";
    if (!isStudent && !isLandlord && !isAdmin) return { ok: false, message: "Not allowed." };
    const cancellable = isAdmin || isStudent ? ["pending", "accepted", "awaiting_payment", "confirmed"] : ["accepted", "awaiting_payment"];
    if (!cancellable.includes(b.status)) return { ok: false, message: "This booking cannot be cancelled." };
    const [processing] = await tx
      .select({ id: payments.id })
      .from(payments)
      .where(and(eq(payments.bookingId, b.id), eq(payments.status, "processing")))
      .limit(1);
    if (processing && !isAdmin) return { ok: false, message: "A payment for this booking is being processed. Please wait for it to complete." };
    await releaseRoom(tx, b);
    await tx.update(bookings).set({ status: "cancelled", cancelledAt: new Date(), cancelledById: me.id }).where(eq(bookings.id, b.id));
    await tx.update(payments).set({ status: "cancelled" }).where(and(eq(payments.bookingId, b.id), eq(payments.status, "pending")));
    const [student] = await tx.select({ name: users.name }).from(users).where(eq(users.id, b.studentId));
    const notes = [];
    if (!isStudent) notes.push({ userId: b.studentId, type: "booking" as const, title: "Booking cancelled", body: `Booking ${b.reference} was cancelled.`, link: `/student/bookings/${b.id}` });
    if (!isLandlord) notes.push({ userId: b.landlordId, type: "booking" as const, title: "Booking cancelled", body: `Booking ${b.reference} (${student?.name ?? "student"}) was cancelled.`, link: "/landlord/bookings" });
    await notify(notes, tx);
    return { ok: true, message: "Booking cancelled." };
  });
}

