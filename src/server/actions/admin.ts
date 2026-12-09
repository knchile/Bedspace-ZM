"use server";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  institutions,
  landlordProfiles,
  landlordVerifications,
  platformCharges,
  platformSettings,
  properties,
  reports,
  reviews,
  users,
} from "@/db/schema";
import {
  chargeSchema,
  fieldErrors,
  formToObject,
  generalSettingsSchema,
  institutionSchema,
  newChargeSchema,
  type ActionState,
} from "@/lib/validation";
import { slugify } from "@/lib/utils";
import { audit } from "../audit";
import { notify } from "../notifications";
import { assertRole } from "../session";
import { paymentsAvailability } from "../payments/provider";
import { adminResolvePayment, verifyPayment } from "../payments/service";
import { cancelBookingAction } from "./bookings";

const uuid = z.uuid();
const note = (fd: FormData, key = "note") => String(fd.get(key) ?? "").trim().slice(0, 2000);

/* ---------------- Landlord verification ---------------- */

export async function reviewVerificationAction(verificationId: string, decision: "approve" | "reject", _: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await assertRole("admin");
  if (!uuid.safeParse(verificationId).success) return { ok: false, message: "Invalid" };
  const reviewNotes = note(fd);
  if (decision === "reject" && reviewNotes.length < 5) return { ok: false, message: "Explain why the verification is rejected so the landlord can fix it." };
  return db.transaction(async (tx) => {
    await tx.execute(sql`select id from landlord_verifications where id = ${verificationId} for update`);
    const [v] = await tx.select().from(landlordVerifications).where(eq(landlordVerifications.id, verificationId));
    if (!v) return { ok: false, message: "Not found" };
    if (v.status !== "pending") return { ok: false, message: `Already ${v.status}.` };
    const status = decision === "approve" ? "verified" : "rejected";
    await tx.update(landlordVerifications).set({ status, reviewedById: admin.id, reviewedAt: new Date(), reviewNotes: reviewNotes || null }).where(eq(landlordVerifications.id, v.id));
    await tx
      .update(landlordProfiles)
      .set({ verificationStatus: status, verifiedAt: status === "verified" ? new Date() : null })
      .where(eq(landlordProfiles.userId, v.landlordId));
    await notify(
      {
        userId: v.landlordId,
        type: "verification",
        title: status === "verified" ? "You're verified ✅" : "Verification not approved",
        body: status === "verified" ? "Your listings now show the Verified landlord badge." : `Reason: ${reviewNotes}. Please update your documents and resubmit.`,
        link: "/landlord/verification",
      },
      tx,
    );
    await audit({ actorId: admin.id, action: `verification.${decision}`, entityType: "landlord_verification", entityId: v.id, details: { landlordId: v.landlordId, notes: reviewNotes } }, tx);
    revalidatePath("/admin/verifications");
    return { ok: true, message: status === "verified" ? "Landlord verified." : "Verification rejected." };
  });
}

export async function revokeVerificationAction(landlordId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await assertRole("admin");
  if (!uuid.safeParse(landlordId).success) return { ok: false };
  const reason = note(fd);
  if (reason.length < 5) return { ok: false, message: "A reason is required." };
  await db.update(landlordProfiles).set({ verificationStatus: "unverified", verifiedAt: null }).where(eq(landlordProfiles.userId, landlordId));
  await notify({ userId: landlordId, type: "verification", title: "Verification revoked", body: `Your verified badge was removed. Reason: ${reason}`, link: "/landlord/verification" });
  await audit({ actorId: admin.id, action: "verification.revoke", entityType: "user", entityId: landlordId, details: { reason } });
  return { ok: true, message: "Verification revoked." };
}

/* ---------------- Property moderation ---------------- */

export async function moderatePropertyAction(propertyId: string, decision: "approve" | "reject" | "suspend" | "restore", _: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await assertRole("admin");
  if (!uuid.safeParse(propertyId).success) return { ok: false };
  const reason = note(fd);
  if ((decision === "reject" || decision === "suspend") && reason.length < 5) return { ok: false, message: "Please give a reason." };
  const [p] = await db.select().from(properties).where(eq(properties.id, propertyId));
  if (!p) return { ok: false, message: "Not found" };
  const map = {
    approve: { status: "published" as const, rejectionReason: null, publishedAt: p.publishedAt ?? new Date() },
    reject: { status: "rejected" as const, rejectionReason: reason },
    suspend: { status: "suspended" as const, rejectionReason: reason },
    restore: { status: "published" as const, rejectionReason: null },
  };
  if (decision === "approve" && p.status !== "pending_review") return { ok: false, message: "Only listings pending review can be approved." };
  if (decision === "restore" && p.status !== "suspended") return { ok: false, message: "Only suspended listings can be restored." };
  await db.update(properties).set(map[decision]).where(eq(properties.id, p.id));
  const titles = { approve: "Listing approved 🎉", reject: "Listing needs changes", suspend: "Listing suspended", restore: "Listing restored" };
  const bodies = {
    approve: `"${p.title}" is now live on BedSpaceZM.`,
    reject: `"${p.title}" was not approved. Reason: ${reason}`,
    suspend: `"${p.title}" was suspended. Reason: ${reason}`,
    restore: `"${p.title}" is live again.`,
  };
  await notify({ userId: p.landlordId, type: "listing", title: titles[decision], body: bodies[decision], link: `/landlord/properties/${p.id}/edit` });
  await audit({ actorId: admin.id, action: `property.${decision}`, entityType: "property", entityId: p.id, details: { reason, title: p.title } });
  revalidatePath(`/property/${p.slug}`);
  revalidatePath("/");
  return { ok: true, message: `Listing ${decision === "approve" ? "approved" : decision === "reject" ? "rejected" : decision === "suspend" ? "suspended" : "restored"}.` };
}

export async function setFeaturedAction(propertyId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await assertRole("admin");
  if (!uuid.safeParse(propertyId).success) return { ok: false };
  const days = z.coerce.number().int().min(0).max(365).safeParse(fd.get("days"));
  if (!days.success) return { ok: false, message: "Enter 0–365 days" };
  await db
    .update(properties)
    .set({ featuredUntil: days.data === 0 ? null : new Date(Date.now() + days.data * 86400_000) })
    .where(eq(properties.id, propertyId));
  await audit({ actorId: admin.id, action: "property.feature", entityType: "property", entityId: propertyId, details: { days: days.data, complimentary: true } });
  return { ok: true, message: days.data === 0 ? "Featured status removed." : `Featured for ${days.data} days.` };
}

/* ---------------- Users ---------------- */

export async function setUserStatusAction(userId: string, status: "active" | "suspended", _: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await assertRole("admin");
  if (!uuid.safeParse(userId).success) return { ok: false };
  if (userId === admin.id) return { ok: false, message: "You cannot suspend your own account." };
  const reason = note(fd);
  if (status === "suspended" && reason.length < 5) return { ok: false, message: "A reason is required." };
  const [u] = await db.select().from(users).where(eq(users.id, userId));
  if (!u) return { ok: false, message: "User not found" };
  if (u.role === "admin") return { ok: false, message: "Administrators cannot be suspended here." };
  await db.update(users).set({ status, suspendedReason: status === "suspended" ? reason : null }).where(eq(users.id, userId));
  await audit({ actorId: admin.id, action: `user.${status === "suspended" ? "suspend" : "reactivate"}`, entityType: "user", entityId: userId, details: { reason } });
  revalidatePath("/admin/users");
  return { ok: true, message: status === "suspended" ? "Account suspended. Their listings are hidden." : "Account reactivated." };
}

/* ---------------- Reports & reviews ---------------- */

export async function resolveReportAction(reportId: string, status: "reviewing" | "resolved" | "dismissed", _: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await assertRole("admin");
  if (!uuid.safeParse(reportId).success) return { ok: false };
  await db.update(reports).set({ status, resolvedById: admin.id, resolutionNotes: note(fd) || null }).where(eq(reports.id, reportId));
  await audit({ actorId: admin.id, action: `report.${status}`, entityType: "report", entityId: reportId, details: { notes: note(fd) } });
  return { ok: true, message: "Report updated." };
}

export async function setReviewStatusAction(reviewId: string, status: "published" | "hidden"): Promise<ActionState> {
  const admin = await assertRole("admin");
  if (!uuid.safeParse(reviewId).success) return { ok: false };
  await db.update(reviews).set({ status }).where(eq(reviews.id, reviewId));
  await audit({ actorId: admin.id, action: `review.${status}`, entityType: "review", entityId: reviewId });
  return { ok: true, message: "Review updated." };
}

/* ---------------- Bookings ---------------- */

export async function adminCancelBookingAction(bookingId: string): Promise<ActionState> {
  const admin = await assertRole("admin");
  const res = await cancelBookingAction(bookingId);
  if (res.ok) await audit({ actorId: admin.id, action: "booking.cancel", entityType: "booking", entityId: bookingId });
  return res;
}

/* ---------------- Payments ---------------- */

export async function adminRecheckPaymentAction(reference: string): Promise<ActionState> {
  const admin = await assertRole("admin");
  const p = await verifyPayment(reference, "admin", admin.id);
  await audit({ actorId: admin.id, action: "payment.recheck", entityType: "payment", entityId: p?.id ?? null, details: { reference, result: p?.status } });
  return { ok: true, message: p ? `Status: ${p.status}` : "Payment not found" };
}

export async function adminResolvePaymentAction(paymentId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await assertRole("admin");
  if (!uuid.safeParse(paymentId).success) return { ok: false };
  const action = z.enum(["mark_failed", "mark_cancelled", "mark_successful"]).safeParse(fd.get("action"));
  const n = note(fd);
  if (!action.success) return { ok: false, message: "Choose an action" };
  if (n.length < 10) return { ok: false, message: "Provide a reconciliation note (e.g. the Lipila transaction ID you confirmed in the dashboard)." };
  if (action.data === "mark_successful" && fd.get("confirm") !== "on")
    return { ok: false, message: "Tick the confirmation box: you must have verified this payment in the Lipila merchant dashboard." };
  try {
    const to = await adminResolvePayment(paymentId, admin.id, action.data, n);
    await audit({ actorId: admin.id, action: `payment.${action.data}`, entityType: "payment", entityId: paymentId, details: { note: n } });
    return { ok: true, message: `Payment marked ${to}.` };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Failed" };
  }
}

/* ---------------- Institutions ---------------- */

export async function saveInstitutionAction(institutionId: string | null, _: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await assertRole("admin");
  const parsed = institutionSchema.safeParse(formToObject(fd));
  if (!parsed.success) return fieldErrors(parsed.error);
  const d = parsed.data;
  const values = {
    name: d.name,
    shortName: d.shortName,
    type: d.type,
    province: d.province,
    town: d.town,
    latitude: typeof d.latitude === "number" ? d.latitude : null,
    longitude: typeof d.longitude === "number" ? d.longitude : null,
    website: d.website ?? null,
    isActive: d.isActive,
  };
  try {
    if (institutionId) {
      if (!uuid.safeParse(institutionId).success) return { ok: false };
      await db.update(institutions).set(values).where(eq(institutions.id, institutionId));
    } else {
      const [created] = await db.insert(institutions).values({ ...values, slug: slugify(d.shortName ? `${d.shortName}` : d.name) }).returning({ id: institutions.id });
      institutionId = created!.id;
    }
  } catch (err) {
    if (String(err).includes("institutions_slug_unique")) return { ok: false, message: "An institution with a similar name/short name already exists." };
    throw err;
  }
  await audit({ actorId: admin.id, action: "institution.save", entityType: "institution", entityId: institutionId, details: values });
  revalidatePath("/admin/institutions");
  return { ok: true, message: "Institution saved.", redirectTo: "/admin/institutions" };
}

/* ---------------- Settings & charges ---------------- */

export async function saveGeneralSettingsAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await assertRole("admin");
  const parsed = generalSettingsSchema.safeParse(formToObject(fd));
  if (!parsed.success) return fieldErrors(parsed.error);
  await db
    .insert(platformSettings)
    .values({ key: "general", value: parsed.data, updatedById: admin.id })
    .onConflictDoUpdate({ target: platformSettings.key, set: { value: parsed.data, updatedById: admin.id, updatedAt: new Date() } });
  await audit({ actorId: admin.id, action: "settings.update", entityType: "settings", entityId: "general", details: parsed.data });
  return { ok: true, message: "Settings saved." };
}

export async function saveChargeAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await assertRole("admin");
  const parsed = chargeSchema.safeParse(formToObject(fd));
  if (!parsed.success) return fieldErrors(parsed.error);
  const d = parsed.data;
  if (d.isActive && !paymentsAvailability().available)
    return { ok: false, message: "Online payments are not configured yet, so paid charges cannot be activated. Configure Lipila first." };
  if (d.isActive && d.amount <= 0) return { ok: false, message: "An active charge must have an amount above zero." };
  const [before] = await db.select().from(platformCharges).where(eq(platformCharges.id, d.id));
  if (!before) return { ok: false, message: "Charge not found" };
  await db
    .update(platformCharges)
    .set({ name: d.name, description: d.description, amount: d.amount, durationDays: typeof d.durationDays === "number" ? d.durationDays : null, isActive: d.isActive })
    .where(eq(platformCharges.id, d.id));
  await audit({ actorId: admin.id, action: "charge.update", entityType: "platform_charge", entityId: d.id, details: { before: { amount: before.amount, isActive: before.isActive }, after: { amount: d.amount, isActive: d.isActive } } });
  return { ok: true, message: `${d.name} saved.` };
}

export async function createChargeAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await assertRole("admin");
  const parsed = newChargeSchema.safeParse(formToObject(fd));
  if (!parsed.success) return fieldErrors(parsed.error);
  try {
    const [c] = await db.insert(platformCharges).values({ ...parsed.data, purpose: "other", isActive: false }).returning({ id: platformCharges.id });
    await audit({ actorId: admin.id, action: "charge.create", entityType: "platform_charge", entityId: c!.id, details: parsed.data });
  } catch (err) {
    if (String(err).includes("platform_charges_code_unique")) return { ok: false, message: "That code is already used." };
    throw err;
  }
  return { ok: true, message: "Charge created (inactive)." };
}

