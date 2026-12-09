"use server";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bookings, notifications, properties, reports, reviews } from "@/db/schema";
import { fieldErrors, formToObject, reportSchema, reviewSchema, type ActionState } from "@/lib/validation";
import { notifyAdmins } from "../notifications";
import { rateLimit } from "../rate-limit";
import { clientIp } from "../request";
import { assertRole, getCurrentUser } from "../session";

export async function reportPropertyAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await getCurrentUser();
  const key = me ? `report:${me.id}` : `report:ip:${await clientIp()}`;
  const rl = await rateLimit(key, 5, 60 * 60);
  if (!rl.ok) return { ok: false, message: "Too many reports. Please try again later." };
  const parsed = reportSchema.safeParse(formToObject(fd));
  if (!parsed.success) return fieldErrors(parsed.error);
  const [p] = await db.select({ id: properties.id, title: properties.title }).from(properties).where(eq(properties.id, parsed.data.propertyId)).limit(1);
  if (!p) return { ok: false, message: "Property not found." };
  await db.insert(reports).values({ ...parsed.data, reporterId: me?.id ?? null });
  await notifyAdmins({ type: "report", title: "Property reported", body: `"${p.title}" was reported: ${parsed.data.reason}.`, link: "/admin/reports" });
  return { ok: true, message: "Thank you. Our trust & safety team will review this report." };
}

export async function submitReviewAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await assertRole("student");
  const parsed = reviewSchema.safeParse(formToObject(fd));
  if (!parsed.success) return fieldErrors(parsed.error);
  // Only students with a confirmed booking can review.
  const [b] = await db
    .select({ id: bookings.id })
    .from(bookings)
    .where(and(eq(bookings.propertyId, parsed.data.propertyId), eq(bookings.studentId, me.id), eq(bookings.status, "confirmed")))
    .limit(1);
  if (!b) return { ok: false, message: "Only students with a confirmed booking can review this property." };
  await db
    .insert(reviews)
    .values({ ...parsed.data, studentId: me.id })
    .onConflictDoUpdate({ target: [reviews.propertyId, reviews.studentId], set: { rating: parsed.data.rating, comment: parsed.data.comment } });
  return { ok: true, message: "Thanks for your review!" };
}

export async function markNotificationReadAction(id: string) {
  const me = await assertRole();
  if (!z.uuid().safeParse(id).success) return;
  await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.id, id), eq(notifications.userId, me.id)));
}

export async function markAllNotificationsReadAction() {
  const me = await assertRole();
  await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, me.id), isNull(notifications.readAt)));
}
