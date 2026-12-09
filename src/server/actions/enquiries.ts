"use server";
import { and, eq, or } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { enquiries, enquiryMessages, properties } from "@/db/schema";
import { enquiryReplySchema, enquirySchema, fieldErrors, formToObject, type ActionState } from "@/lib/validation";
import { notify } from "../notifications";
import { rateLimit } from "../rate-limit";
import { assertRole } from "../session";

export async function createEnquiryAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await assertRole("student");
  const rl = await rateLimit(`enquiry:${me.id}`, 15, 60 * 60);
  if (!rl.ok) return { ok: false, message: "You've sent many enquiries recently. Please try again later." };
  const parsed = enquirySchema.safeParse(formToObject(fd));
  if (!parsed.success) return fieldErrors(parsed.error);
  const [p] = await db.select().from(properties).where(and(eq(properties.id, parsed.data.propertyId), eq(properties.status, "published"))).limit(1);
  if (!p) return { ok: false, message: "Property not found." };

  // Continue an existing open conversation for the same property.
  const [existing] = await db
    .select()
    .from(enquiries)
    .where(and(eq(enquiries.propertyId, p.id), eq(enquiries.studentId, me.id), or(eq(enquiries.status, "open"), eq(enquiries.status, "replied"))))
    .limit(1);
  const enquiryId = await db.transaction(async (tx) => {
    let id = existing?.id;
    if (!id) {
      const [e] = await tx.insert(enquiries).values({ propertyId: p.id, studentId: me.id, landlordId: p.landlordId, subject: p.title.slice(0, 150) }).returning({ id: enquiries.id });
      id = e!.id;
    } else {
      await tx.update(enquiries).set({ status: "open", lastMessageAt: new Date() }).where(eq(enquiries.id, id));
    }
    await tx.insert(enquiryMessages).values({ enquiryId: id, senderId: me.id, body: parsed.data.message });
    await notify({ userId: p.landlordId, type: "enquiry", title: "New enquiry", body: `${me.name} asked about "${p.title}".`, link: `/landlord/enquiries/${id}` }, tx);
    return id;
  });
  return { ok: true, message: "Message sent to the landlord.", redirectTo: `/student/enquiries/${enquiryId}` };
}

export async function replyEnquiryAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await assertRole("student", "landlord");
  const rl = await rateLimit(`enquiry-reply:${me.id}`, 60, 60 * 60);
  if (!rl.ok) return { ok: false, message: "Slow down a little and try again shortly." };
  const parsed = enquiryReplySchema.safeParse(formToObject(fd));
  if (!parsed.success) return fieldErrors(parsed.error);
  const [e] = await db.select().from(enquiries).where(eq(enquiries.id, parsed.data.enquiryId)).limit(1);
  if (!e || (e.studentId !== me.id && e.landlordId !== me.id)) return { ok: false, message: "Conversation not found." };
  if (e.status === "closed") return { ok: false, message: "This conversation is closed." };
  const isLandlord = e.landlordId === me.id;
  await db.transaction(async (tx) => {
    await tx.insert(enquiryMessages).values({ enquiryId: e.id, senderId: me.id, body: parsed.data.body });
    await tx.update(enquiries).set({ status: isLandlord ? "replied" : "open", lastMessageAt: new Date() }).where(eq(enquiries.id, e.id));
    await notify(
      {
        userId: isLandlord ? e.studentId : e.landlordId,
        type: "enquiry",
        title: isLandlord ? "Landlord replied" : "New message from student",
        body: `${me.name}: ${parsed.data.body.slice(0, 120)}`,
        link: isLandlord ? `/student/enquiries/${e.id}` : `/landlord/enquiries/${e.id}`,
      },
      tx,
    );
  });
  return { ok: true };
}

export async function closeEnquiryAction(enquiryId: string): Promise<ActionState> {
  const me = await assertRole("student", "landlord");
  if (!z.uuid().safeParse(enquiryId).success) return { ok: false, message: "Invalid" };
  const res = await db
    .update(enquiries)
    .set({ status: "closed" })
    .where(and(eq(enquiries.id, enquiryId), or(eq(enquiries.studentId, me.id), eq(enquiries.landlordId, me.id))))
    .returning();
  return res.length ? { ok: true, message: "Conversation closed." } : { ok: false, message: "Not found." };
}
