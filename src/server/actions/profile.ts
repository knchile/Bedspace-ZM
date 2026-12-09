"use server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { landlordProfiles, studentProfiles, users } from "@/db/schema";
import { fieldErrors, formToObject, landlordProfileSchema, studentProfileSchema, type ActionState } from "@/lib/validation";
import { assertRole } from "../session";

export async function updateStudentProfile(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await assertRole("student");
  const parsed = studentProfileSchema.safeParse(formToObject(fd));
  if (!parsed.success) return fieldErrors(parsed.error);
  const d = parsed.data;
  await db.transaction(async (tx) => {
    await tx.update(users).set({ name: d.name, phone: d.phone }).where(eq(users.id, me.id));
    const values = {
      institutionId: d.institutionId,
      programme: d.programme,
      yearOfStudy: typeof d.yearOfStudy === "number" ? d.yearOfStudy : null,
      gender: d.gender ?? null,
      whatsapp: d.whatsapp,
      bio: d.bio,
    };
    await tx.insert(studentProfiles).values({ userId: me.id, ...values }).onConflictDoUpdate({ target: studentProfiles.userId, set: values });
  });
  return { ok: true, message: "Profile saved." };
}

export async function updateLandlordProfile(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await assertRole("landlord");
  const parsed = landlordProfileSchema.safeParse(formToObject(fd));
  if (!parsed.success) return fieldErrors(parsed.error);
  const d = parsed.data;
  await db.transaction(async (tx) => {
    await tx.update(users).set({ name: d.name, phone: d.phone }).where(eq(users.id, me.id));
    // verificationStatus is intentionally NOT writable here.
    const values = { businessName: d.businessName, whatsapp: d.whatsapp, province: d.province ?? null, town: d.town, bio: d.bio };
    await tx.insert(landlordProfiles).values({ userId: me.id, ...values }).onConflictDoUpdate({ target: landlordProfiles.userId, set: values });
  });
  return { ok: true, message: "Profile saved." };
}
