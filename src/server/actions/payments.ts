"use server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { payments } from "@/db/schema";
import { fieldErrors, formToObject, mobileMoneyPaySchema, type ActionState } from "@/lib/validation";
import { rateLimit } from "../rate-limit";
import { assertRole } from "../session";
import { createPendingPayment, startCardPayment, startMobileMoneyPayment, verifyPayment } from "../payments/service";

function errMsg(err: unknown) {
  return err instanceof Error ? err.message : "Something went wrong.";
}

export async function startPropertyPaymentAction(propertyId: string, type: "listing" | "featured"): Promise<ActionState> {
  const me = await assertRole("landlord");
  if (!z.uuid().safeParse(propertyId).success) return { ok: false, message: "Invalid property" };
  try {
    const p = await createPendingPayment({ userId: me.id, purpose: type === "listing" ? "listing_fee" : "featured_listing", propertyId });
    return { ok: true, redirectTo: `/pay/${p.reference}` };
  } catch (err) {
    return { ok: false, message: errMsg(err) };
  }
}

export async function payWithMobileMoneyAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await assertRole();
  const rl = await rateLimit(`pay:${me.id}`, 10, 15 * 60);
  if (!rl.ok) return { ok: false, message: "Too many payment attempts. Please wait a few minutes." };
  const parsed = mobileMoneyPaySchema.safeParse(formToObject(fd));
  if (!parsed.success) return fieldErrors(parsed.error);
  try {
    const r = await startMobileMoneyPayment(parsed.data.reference, me.id, parsed.data.phone);
    return {
      ok: r.status !== "failed",
      message: r.message,
      redirectTo: r.reference !== parsed.data.reference ? `/pay/${r.reference}` : undefined,
    };
  } catch (err) {
    return { ok: false, message: errMsg(err) };
  }
}

export async function payWithCardAction(reference: string): Promise<ActionState> {
  const me = await assertRole();
  const rl = await rateLimit(`pay:${me.id}`, 10, 15 * 60);
  if (!rl.ok) return { ok: false, message: "Too many payment attempts. Please wait a few minutes." };
  try {
    const url = await startCardPayment(reference, me.id);
    return { ok: true, redirectTo: url };
  } catch (err) {
    return { ok: false, message: errMsg(err) };
  }
}

/** Polled by the payment page. Triggers a server-side verification with the provider. */
export async function refreshPaymentStatusAction(reference: string): Promise<{ status: string | null }> {
  const me = await assertRole();
  const [p] = await db.select().from(payments).where(and(eq(payments.reference, reference), eq(payments.userId, me.id))).limit(1);
  if (!p) return { status: null };
  if (p.status === "processing") {
    const rl = await rateLimit(`paycheck:${p.id}`, 40, 10 * 60);
    if (rl.ok) {
      const updated = await verifyPayment(reference, "poll", me.id);
      return { status: updated?.status ?? p.status };
    }
  }
  return { status: p.status };
}
