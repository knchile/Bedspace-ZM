"use server";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { properties, propertyAmenities, propertyImages, bookings } from "@/db/schema";
import { CHARGE_CODES } from "@/lib/constants";
import { fieldErrors, formToObject, propertySchema, type ActionState } from "@/lib/validation";
import { randomCode, slugify } from "@/lib/utils";
import { audit } from "../audit";
import { notifyAdmins } from "../notifications";
import { getActiveCharge, getSettings } from "../settings";
import { deleteStoredImage } from "../storage";
import { assertRole } from "../session";

async function ownedProperty(landlordId: string, propertyId: string) {
  if (!z.uuid().safeParse(propertyId).success) return null;
  const [p] = await db.select().from(properties).where(and(eq(properties.id, propertyId), eq(properties.landlordId, landlordId))).limit(1);
  return p ?? null;
}

function toValues(d: z.infer<typeof propertySchema>) {
  return {
    title: d.title,
    description: d.description,
    category: d.category as (typeof properties.$inferInsert)["category"],
    occupancyType: d.occupancyType,
    genderPolicy: d.genderPolicy,
    province: d.province,
    town: d.town,
    area: d.area,
    address: d.address,
    latitude: typeof d.latitude === "number" ? d.latitude : null,
    longitude: typeof d.longitude === "number" ? d.longitude : null,
    institutionId: d.institutionId,
    distanceKm: typeof d.distanceKm === "number" ? d.distanceKm : null,
    priceMonthly: d.priceMonthly,
    depositAmount: typeof d.depositAmount === "number" ? d.depositAmount : null,
    totalRooms: d.totalRooms,
    availableRooms: d.availableRooms,
    availableFrom: d.availableFrom ?? null,
    furnished: d.furnished,
    hasElectricity: d.hasElectricity,
    hasWater: d.hasWater,
    hasWifi: d.hasWifi,
    bathroomType: d.bathroomType,
  };
}

export async function createPropertyAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await assertRole("landlord");
  const parsed = propertySchema.safeParse(formToObject(fd, ["amenityIds"]));
  if (!parsed.success) return fieldErrors(parsed.error);
  const d = parsed.data;
  const slug = `${slugify(`${d.title} ${d.town}`)}-${randomCode(5).toLowerCase()}`;
  const id = await db.transaction(async (tx) => {
    const [p] = await tx.insert(properties).values({ ...toValues(d), landlordId: me.id, slug, status: "draft" }).returning({ id: properties.id });
    if (d.amenityIds.length) await tx.insert(propertyAmenities).values(d.amenityIds.map((a) => ({ propertyId: p!.id, amenityId: a }))).onConflictDoNothing();
    return p!.id;
  });
  return { ok: true, message: "Property saved as draft. Now add photos.", redirectTo: `/landlord/properties/${id}/edit?step=photos` };
}

/** Fields whose change sends a published listing back to moderation. */
const SENSITIVE = ["title", "description", "category", "town", "area", "address", "province"] as const;

export async function updatePropertyAction(propertyId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const me = await assertRole("landlord");
  const existing = await ownedProperty(me.id, propertyId);
  if (!existing) return { ok: false, message: "Property not found." };
  if (existing.status === "suspended") return { ok: false, message: "This listing is suspended. Contact support." };
  const parsed = propertySchema.safeParse(formToObject(fd, ["amenityIds"]));
  if (!parsed.success) return fieldErrors(parsed.error);
  const values = toValues(parsed.data);

  // Rooms currently held by accepted/awaiting-payment bookings cannot be "released" by editing.
  const settings = await getSettings();
  const needsReview =
    existing.status === "published" &&
    settings.requireListingReview &&
    SENSITIVE.some((k) => String(existing[k] ?? "") !== String(values[k] ?? ""));

  await db.transaction(async (tx) => {
    await tx
      .update(properties)
      .set({ ...values, ...(needsReview ? { status: "pending_review" as const } : {}) })
      .where(eq(properties.id, propertyId));
    await tx.delete(propertyAmenities).where(eq(propertyAmenities.propertyId, propertyId));
    if (parsed.data.amenityIds.length)
      await tx.insert(propertyAmenities).values(parsed.data.amenityIds.map((a) => ({ propertyId, amenityId: a }))).onConflictDoNothing();
    if (needsReview)
      await notifyAdmins({ type: "listing", title: "Listing changed – review needed", body: `"${values.title}" was edited and needs re-approval.`, link: `/admin/properties/${propertyId}` }, tx);
  });
  revalidatePath(`/property/${existing.slug}`);
  return { ok: true, message: needsReview ? "Saved. Key details changed, so the listing is back in review." : "Changes saved." };
}

export async function updateAvailabilityAction(propertyId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const me = await assertRole("landlord");
  const p = await ownedProperty(me.id, propertyId);
  if (!p) return { ok: false, message: "Property not found." };
  const parsed = z
    .object({ availableRooms: z.coerce.number().int().min(0).max(p.totalRooms), priceMonthly: z.coerce.number().int().min(50).max(100000) })
    .safeParse(formToObject(fd));
  if (!parsed.success) return fieldErrors(parsed.error);
  await db.update(properties).set(parsed.data).where(eq(properties.id, p.id));
  revalidatePath(`/property/${p.slug}`);
  return { ok: true, message: "Availability updated." };
}

export async function submitForReviewAction(propertyId: string): Promise<ActionState> {
  const me = await assertRole("landlord");
  const p = await ownedProperty(me.id, propertyId);
  if (!p) return { ok: false, message: "Property not found." };
  if (!["draft", "rejected", "archived"].includes(p.status)) return { ok: false, message: "This listing has already been submitted." };
  const [{ n }] = (await db.select({ n: sql<number>`count(*)::int` }).from(propertyImages).where(eq(propertyImages.propertyId, p.id))) as [{ n: number }];
  if (n < 1) return { ok: false, message: "Add at least one photo before submitting." };

  const listingCharge = await getActiveCharge(CHARGE_CODES.listing);
  if (listingCharge && !p.listingFeePaid) {
    return { ok: true, message: `A listing fee of K${listingCharge.amount} applies.`, redirectTo: `/landlord/properties/${p.id}/pay?type=listing` };
  }
  const settings = await getSettings();
  const next = settings.requireListingReview ? "pending_review" : "published";
  await db
    .update(properties)
    .set({ status: next, rejectionReason: null, ...(next === "published" ? { publishedAt: p.publishedAt ?? new Date() } : {}) })
    .where(eq(properties.id, p.id));
  if (next === "pending_review")
    await notifyAdmins({ type: "listing", title: "New listing awaiting review", body: `"${p.title}" in ${p.town} was submitted for review.`, link: `/admin/properties/${p.id}` });
  revalidatePath("/landlord/properties");
  return { ok: true, message: next === "published" ? "Your listing is live!" : "Submitted for review. We'll notify you once approved." };
}

export async function archivePropertyAction(propertyId: string): Promise<ActionState> {
  const me = await assertRole("landlord");
  const p = await ownedProperty(me.id, propertyId);
  if (!p) return { ok: false, message: "Property not found." };
  const [{ n }] = (await db
    .select({ n: sql<number>`count(*)::int` })
    .from(bookings)
    .where(and(eq(bookings.propertyId, p.id), inArray(bookings.status, ["accepted", "awaiting_payment"])))) as [{ n: number }];
  if (n > 0) return { ok: false, message: "Resolve accepted bookings before unpublishing this listing." };
  await db.update(properties).set({ status: "archived" }).where(eq(properties.id, p.id));
  revalidatePath("/landlord/properties");
  return { ok: true, message: "Listing unpublished." };
}

export async function deletePropertyAction(propertyId: string): Promise<ActionState> {
  const me = await assertRole("landlord");
  const p = await ownedProperty(me.id, propertyId);
  if (!p) return { ok: false, message: "Property not found." };
  const [{ n }] = (await db.select({ n: sql<number>`count(*)::int` }).from(bookings).where(eq(bookings.propertyId, p.id))) as [{ n: number }];
  if (n > 0) return { ok: false, message: "Properties with booking history cannot be deleted. Unpublish it instead." };
  const imgs = await db.select().from(propertyImages).where(eq(propertyImages.propertyId, p.id));
  await db.delete(properties).where(eq(properties.id, p.id));
  await Promise.all(imgs.map((i) => deleteStoredImage(i.storageProvider, i.storageKey)));
  await audit({ actorId: me.id, action: "property.delete", entityType: "property", entityId: p.id, details: { title: p.title } });
  return { ok: true, message: "Property deleted.", redirectTo: "/landlord/properties" };
}

export async function deleteImageAction(imageId: string): Promise<ActionState> {
  const me = await assertRole("landlord");
  if (!z.uuid().safeParse(imageId).success) return { ok: false, message: "Invalid image" };
  const [img] = await db
    .select({ img: propertyImages, landlordId: properties.landlordId })
    .from(propertyImages)
    .innerJoin(properties, eq(properties.id, propertyImages.propertyId))
    .where(eq(propertyImages.id, imageId))
    .limit(1);
  if (!img || img.landlordId !== me.id) return { ok: false, message: "Image not found" };
  await db.delete(propertyImages).where(eq(propertyImages.id, imageId));
  await deleteStoredImage(img.img.storageProvider, img.img.storageKey);
  return { ok: true, message: "Photo removed." };
}

export async function makeCoverImageAction(imageId: string): Promise<ActionState> {
  const me = await assertRole("landlord");
  if (!z.uuid().safeParse(imageId).success) return { ok: false, message: "Invalid image" };
  const [img] = await db
    .select({ propertyId: propertyImages.propertyId, landlordId: properties.landlordId })
    .from(propertyImages)
    .innerJoin(properties, eq(properties.id, propertyImages.propertyId))
    .where(eq(propertyImages.id, imageId))
    .limit(1);
  if (!img || img.landlordId !== me.id) return { ok: false, message: "Image not found" };
  await db.transaction(async (tx) => {
    await tx.update(propertyImages).set({ sortOrder: sql`${propertyImages.sortOrder} + 1` }).where(eq(propertyImages.propertyId, img.propertyId));
    await tx.update(propertyImages).set({ sortOrder: 0 }).where(eq(propertyImages.id, imageId));
  });
  return { ok: true, message: "Cover photo updated." };
}
