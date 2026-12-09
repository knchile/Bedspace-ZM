"use server";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { landlordProfiles, landlordVerifications, verificationDocuments } from "@/db/schema";
import { fieldErrors, formToObject, verificationSchema, type ActionState } from "@/lib/validation";
import { notifyAdmins } from "../notifications";
import { assertRole } from "../session";

/**
 * Landlord submits verification. Uploading documents NEVER grants a badge:
 * the status only becomes "pending" until an administrator approves it.
 */
export async function submitVerificationAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await assertRole("landlord");
  const raw = formToObject(fd, ["documentIds"]);
  const parsed = verificationSchema.safeParse(raw);
  if (!parsed.success) return fieldErrors(parsed.error);
  const docIds = z.array(z.uuid()).max(10).safeParse(raw.documentIds);
  if (!docIds.success || docIds.data.length === 0) return { ok: false, message: "Upload your identity document and proof of ownership or authority." };

  const [profile] = await db.select().from(landlordProfiles).where(eq(landlordProfiles.userId, me.id));
  if (profile?.verificationStatus === "verified") return { ok: false, message: "Your account is already verified." };
  if (profile?.verificationStatus === "pending") return { ok: false, message: "Your verification is already under review." };

  // Documents must belong to this user and not be attached to another submission.
  const docs = await db
    .select()
    .from(verificationDocuments)
    .where(and(inArray(verificationDocuments.id, docIds.data), eq(verificationDocuments.ownerId, me.id), isNull(verificationDocuments.verificationId)));
  if (docs.length !== docIds.data.length) return { ok: false, message: "Some documents could not be found. Please upload them again." };
  const types = new Set(docs.map((d) => d.docType));
  if (!types.has("nrc") && !types.has("passport")) return { ok: false, message: "An NRC or passport is required." };
  if (!["title_deed", "lease_agreement", "authority_letter", "utility_bill"].some((t) => types.has(t as never)))
    return { ok: false, message: "Upload proof of ownership or authority to rent (title deed, lease, authority letter or utility bill)." };

  await db.transaction(async (tx) => {
    const [v] = await tx
      .insert(landlordVerifications)
      .values({ landlordId: me.id, status: "pending", ...parsed.data })
      .returning({ id: landlordVerifications.id });
    await tx.update(verificationDocuments).set({ verificationId: v!.id }).where(inArray(verificationDocuments.id, docIds.data));
    await tx
      .insert(landlordProfiles)
      .values({ userId: me.id, verificationStatus: "pending" })
      .onConflictDoUpdate({ target: landlordProfiles.userId, set: { verificationStatus: "pending" } });
    await notifyAdmins({ type: "verification", title: "New landlord verification", body: `${parsed.data.fullName} submitted verification documents.`, link: `/admin/verifications/${v!.id}` }, tx);
  });
  return { ok: true, message: "Submitted! Our team will review your documents, usually within 2 working days." };
}

export async function deleteUnsubmittedDocumentAction(docId: string): Promise<ActionState> {
  const me = await assertRole("landlord");
  if (!z.uuid().safeParse(docId).success) return { ok: false };
  await db
    .delete(verificationDocuments)
    .where(and(eq(verificationDocuments.id, docId), eq(verificationDocuments.ownerId, me.id), isNull(verificationDocuments.verificationId), sql`${verificationDocuments.propertyId} is null`));
  return { ok: true };
}
