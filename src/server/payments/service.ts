import "server-only";
import crypto from "node:crypto";
import { and, eq, inArray, lt, sql } from "drizzle-orm";
import { db, type Tx } from "@/db";
import { bookings, paymentEvents, payments, paymentWebhookEvents, properties, users, type Payment } from "@/db/schema";
import { SITE, CHARGE_CODES, PAYMENT_PURPOSE_LABELS } from "@/lib/constants";
import { randomCode } from "@/lib/utils";
import { notify, notifyAdmins } from "../notifications";
import { getActiveCharge, getSettings } from "../settings";
import { getPaymentProvider } from "./provider";
import { PaymentsUnavailableError, type ProviderStatusResult } from "./types";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

type Status = Payment["status"];
const OPEN_STATUSES: Status[] = ["pending", "processing"];

function callbackSecret() {
  const s = process.env.PAYMENT_CALLBACK_SECRET || process.env.AUTH_SECRET;
  if (!s) throw new Error("PAYMENT_CALLBACK_SECRET (or AUTH_SECRET) must be set");
  return s;
}

/** Per-payment unguessable token appended to our callback URL (our own mechanism, not Lipila's). */
export function callbackToken(reference: string) {
  return crypto.createHmac("sha256", callbackSecret()).update(`cb:${reference}`).digest("hex").slice(0, 32);
}

export function verifyCallbackToken(reference: string, token: string | null) {
  if (!token) return false;
  const expected = Buffer.from(callbackToken(reference));
  const given = Buffer.from(token);
  return expected.length === given.length && crypto.timingSafeEqual(expected, given);
}

function callbackUrl(reference: string) {
  const base = (process.env.PAYMENT_CALLBACK_BASE_URL || SITE.url).replace(/\/$/, "");
  return `${base}/api/payments/lipila/callback?ref=${encodeURIComponent(reference)}&token=${callbackToken(reference)}`;
}

function newReference(purpose: Payment["purpose"]) {
  const tag = { listing_fee: "LST", featured_listing: "FTR", booking_fee: "BKG", other: "OTH" }[purpose];
  return `BSZ-${tag}-${randomCode(10)}`;
}

async function logEvent(
  tx: Tx | typeof db,
  e: { paymentId: string; type: string; from?: Status | null; to?: Status | null; actorId?: string | null; data?: Record<string, unknown> },
) {
  await tx.insert(paymentEvents).values({
    paymentId: e.paymentId,
    type: e.type,
    fromStatus: e.from ?? null,
    toStatus: e.to ?? null,
    actorId: e.actorId ?? null,
    data: e.data ?? {},
  });
}

/* ------------------------------------------------------------------ */
/* Creating payments (amounts always computed server-side)             */
/* ------------------------------------------------------------------ */

type CreateInput =
  | { userId: string; purpose: "listing_fee"; propertyId: string }
  | { userId: string; purpose: "featured_listing"; propertyId: string }
  | { userId: string; purpose: "booking_fee"; bookingId: string }
  | { userId: string; purpose: "other"; chargeCode: string };

export async function createPendingPayment(input: CreateInput): Promise<Payment> {
  const provider = getPaymentProvider();
  const cfg = provider.configurationStatus();
  if (!cfg.ok) throw new PaymentsUnavailableError("Online payments are not available yet. Please try again later.");

  let amount: number;
  let description: string;
  let chargeId: string | null = null;
  let propertyId: string | null = null;
  let bookingId: string | null = null;

  if (input.purpose === "booking_fee") {
    const [b] = await db.select().from(bookings).where(eq(bookings.id, input.bookingId)).limit(1);
    if (!b || b.studentId !== input.userId) throw new Error("Booking not found");
    if (b.status !== "awaiting_payment") throw new Error("This booking is not awaiting payment");
    if (!b.bookingFee || b.bookingFee <= 0) throw new Error("No booking fee applies to this booking");
    amount = b.bookingFee;
    description = `Booking fee – ${b.reference}`;
    bookingId = b.id;
    propertyId = b.propertyId;
  } else if (input.purpose === "listing_fee" || input.purpose === "featured_listing") {
    const code = input.purpose === "listing_fee" ? CHARGE_CODES.listing : CHARGE_CODES.featured;
    const charge = await getActiveCharge(code);
    if (!charge) throw new Error("This service does not currently require payment");
    const [p] = await db.select().from(properties).where(eq(properties.id, input.propertyId)).limit(1);
    if (!p || p.landlordId !== input.userId) throw new Error("Property not found");
    if (input.purpose === "listing_fee" && p.listingFeePaid) throw new Error("The listing fee has already been paid");
    if (input.purpose === "featured_listing" && p.status !== "published")
      throw new Error("Only published listings can be featured");
    amount = charge.amount;
    chargeId = charge.id;
    propertyId = p.id;
    description = `${charge.name} – ${p.title}`.slice(0, 200);
  } else {
    const charge = await getActiveCharge(input.chargeCode);
    if (!charge || charge.purpose !== "other") throw new Error("Charge not available");
    amount = charge.amount;
    chargeId = charge.id;
    description = charge.name;
  }

  // Idempotency: reuse an open payment for the same thing instead of creating duplicates.
  const existing = await db
    .select()
    .from(payments)
    .where(
      and(
        eq(payments.userId, input.userId),
        eq(payments.purpose, input.purpose),
        inArray(payments.status, OPEN_STATUSES),
        bookingId ? eq(payments.bookingId, bookingId) : sql`true`,
        propertyId && !bookingId ? eq(payments.propertyId, propertyId) : sql`true`,
        chargeId ? eq(payments.chargeId, chargeId) : sql`true`,
        sql`${payments.expiresAt} > now()`,
      ),
    )
    .limit(1);
  if (existing[0] && existing[0].amount === amount) return existing[0];

  const settings = await getSettings();
  const [created] = await db
    .insert(payments)
    .values({
      reference: newReference(input.purpose),
      userId: input.userId,
      purpose: input.purpose,
      chargeId,
      bookingId,
      propertyId,
      description,
      amount,
      currency: "ZMW",
      status: "pending",
      provider: provider.name,
      environment: provider.environment,
      expiresAt: new Date(Date.now() + Math.max(1, settings.paymentWindowHours) * 3600_000),
    })
    .returning();
  await logEvent(db, { paymentId: created!.id, type: "created", to: "pending", actorId: input.userId, data: { amount, purpose: input.purpose } });
  return created!;
}

/* ------------------------------------------------------------------ */
/* Starting checkout                                                   */
/* ------------------------------------------------------------------ */

export async function startMobileMoneyPayment(reference: string, userId: string, phone: string) {
  const provider = getPaymentProvider();
  const cfg = provider.configurationStatus();
  if (!cfg.ok) throw new PaymentsUnavailableError("Online payments are not available yet.");

  const [p] = await db.select().from(payments).where(eq(payments.reference, reference)).limit(1);
  if (!p || p.userId !== userId) throw new Error("Payment not found");
  if (p.status !== "pending" && p.status !== "failed")
    throw new Error(p.status === "processing" ? "A payment prompt is already in progress. Check your phone." : "This payment can no longer be started.");
  if (p.expiresAt && p.expiresAt < new Date()) throw new Error("This payment has expired. Please start again.");
  if (p.provider !== provider.name) throw new Error("This payment was created with a different provider. Please start again.");

  // Retrying a failed attempt needs a fresh reference at the provider, so we
  // never reuse a reference the provider has already seen.
  let payment = p;
  if (p.status === "failed") {
    const [np] = await db
      .insert(payments)
      .values({
        ...p,
        id: undefined as never,
        reference: newReference(p.purpose),
        status: "pending",
        providerTransactionId: null,
        failureReason: null,
        createdAt: undefined as never,
        updatedAt: undefined as never,
        metadata: { retryOf: p.reference },
      })
      .returning();
    await logEvent(db, { paymentId: np!.id, type: "created", to: "pending", actorId: userId, data: { retryOf: p.reference } });
    payment = np!;
  }

  // Claim the payment atomically so double-clicks don't send two prompts.
  const claimed = await db
    .update(payments)
    .set({ status: "processing", method: "mobile_money", payerPhone: phone })
    .where(and(eq(payments.id, payment.id), eq(payments.status, "pending")))
    .returning();
  if (!claimed.length) throw new Error("This payment is already being processed.");
  await logEvent(db, { paymentId: payment.id, type: "initiated", from: "pending", to: "processing", actorId: userId, data: { method: "mobile_money" } });

  let result;
  try {
    result = await provider.initiateMobileMoney({
      reference: payment.reference,
      amount: payment.amount,
      currency: payment.currency,
      phone,
      narration: payment.description.slice(0, 60),
      callbackUrl: callbackUrl(payment.reference),
    });
  } catch (err) {
    // Network error: the provider MAY have received the request, so keep it
    // "processing" and let status checks resolve it rather than marking failed.
    await logEvent(db, { paymentId: payment.id, type: "provider_error", data: { error: String(err) } });
    return { reference: payment.reference, status: "processing" as const, message: "We could not confirm the request. We'll keep checking." };
  }

  await logEvent(db, { paymentId: payment.id, type: "provider_response", data: { raw: result.raw as Record<string, unknown>, accepted: result.accepted } });
  if (!result.accepted) {
    await db
      .update(payments)
      .set({ status: "failed", failureReason: result.message ?? "Payment request was declined" })
      .where(eq(payments.id, payment.id));
    await logEvent(db, { paymentId: payment.id, type: "status_change", from: "processing", to: "failed", data: { reason: result.message } });
    return { reference: payment.reference, status: "failed" as const, message: result.message ?? "The payment request was declined." };
  }
  if (result.providerTransactionId) {
    await db.update(payments).set({ providerTransactionId: result.providerTransactionId }).where(eq(payments.id, payment.id)).catch(() => undefined);
  }
  return { reference: payment.reference, status: "processing" as const, message: result.message ?? "Approve the payment prompt on your phone." };
}

export async function startCardPayment(reference: string, userId: string) {
  const provider = getPaymentProvider();
  if (!provider.configurationStatus().ok || !provider.supportsCard) throw new PaymentsUnavailableError("Card payments are not available.");
  const [p] = await db.select().from(payments).where(eq(payments.reference, reference)).limit(1);
  if (!p || p.userId !== userId) throw new Error("Payment not found");
  if (p.status !== "pending") throw new Error("This payment can no longer be started.");
  const [u] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const [firstName, ...rest] = (u?.name ?? "Customer").split(" ");
  const claimed = await db
    .update(payments)
    .set({ status: "processing", method: "card" })
    .where(and(eq(payments.id, p.id), eq(payments.status, "pending")))
    .returning();
  if (!claimed.length) throw new Error("This payment is already being processed.");
  await logEvent(db, { paymentId: p.id, type: "initiated", from: "pending", to: "processing", actorId: userId, data: { method: "card" } });
  const result = await provider.initiateCard({
    reference: p.reference,
    amount: p.amount,
    currency: p.currency,
    narration: p.description.slice(0, 60),
    callbackUrl: callbackUrl(p.reference),
    redirectUrl: `${SITE.url}/pay/${p.reference}`,
    customer: { firstName: firstName ?? "Customer", lastName: rest.join(" ") || "-", email: u?.email ?? "", phone: u?.phone ?? "" },
  });
  await logEvent(db, { paymentId: p.id, type: "provider_response", data: { raw: result.raw as Record<string, unknown>, accepted: result.accepted } });
  if (!result.accepted || !result.redirectUrl) {
    await db.update(payments).set({ status: "failed", failureReason: result.message ?? "Card checkout unavailable" }).where(eq(payments.id, p.id));
    await logEvent(db, { paymentId: p.id, type: "status_change", from: "processing", to: "failed" });
    throw new Error(result.message ?? "Card checkout could not be started.");
  }
  await db.update(payments).set({ checkoutUrl: result.redirectUrl, providerTransactionId: result.providerTransactionId ?? null }).where(eq(payments.id, p.id));
  return result.redirectUrl;
}

/* ------------------------------------------------------------------ */
/* Verification & activation                                           */
/* ------------------------------------------------------------------ */

/**
 * Ask the provider for the authoritative status and apply it.
 * This is the ONLY path (apart from audited admin reconciliation) that can
 * mark a payment successful.
 */
export async function verifyPayment(reference: string, source: "webhook" | "poll" | "admin" | "cron", actorId?: string) {
  const [p] = await db.select().from(payments).where(eq(payments.reference, reference)).limit(1);
  if (!p) return null;
  if (!OPEN_STATUSES.includes(p.status)) return p; // terminal — idempotent no-op

  const provider = getPaymentProvider();
  if (p.provider !== provider.name || !provider.configurationStatus().ok) return p;

  let result: ProviderStatusResult;
  try {
    result = await provider.checkStatus(reference);
  } catch (err) {
    await logEvent(db, { paymentId: p.id, type: "status_check_error", actorId, data: { source, error: String(err) } });
    return p;
  }
  await logEvent(db, { paymentId: p.id, type: "status_check", actorId, data: { source, state: result.state, raw: result.raw as Record<string, unknown> } });
  return applyProviderResult(p.id, result, actorId ?? null);
}

async function applyProviderResult(paymentId: string, result: ProviderStatusResult, actorId: string | null) {
  return db.transaction(async (tx) => {
    // Row lock => concurrent webhooks / polls are serialised (idempotent processing).
    const locked = await tx.execute<{ id: string }>(sql`select id from payments where id = ${paymentId} for update`);
    if (!locked.rows.length) return null;
    const [p] = await tx.select().from(payments).where(eq(payments.id, paymentId));
    if (!p || !OPEN_STATUSES.includes(p.status)) return p ?? null;

    if (result.state === "successful") {
      // Defend against tampering / mismatches: amount and currency must match what we charged.
      if (result.amount !== undefined && Math.abs(result.amount - p.amount) > 0.009) {
        await logEvent(tx, { paymentId: p.id, type: "amount_mismatch", data: { expected: p.amount, received: result.amount } });
        await notifyAdmins({ type: "payment", title: "Payment amount mismatch", body: `Payment ${p.reference} reported K${result.amount} but K${p.amount} was expected. Review required.`, link: `/admin/payments/${p.id}` }, tx);
        return p;
      }
      if (result.currency && result.currency.toUpperCase() !== p.currency) {
        await logEvent(tx, { paymentId: p.id, type: "currency_mismatch", data: { expected: p.currency, received: result.currency } });
        return p;
      }
      const now = new Date();
      await tx
        .update(payments)
        .set({ status: "successful", paidAt: now, verifiedAt: now, providerTransactionId: result.providerTransactionId ?? p.providerTransactionId })
        .where(eq(payments.id, p.id));
      await logEvent(tx, { paymentId: p.id, type: "status_change", from: p.status, to: "successful", actorId, data: { verifiedVia: "provider_status_check" } });
      await activateService(tx, { ...p, status: "successful" });
      return { ...p, status: "successful" as const };
    }

    if (result.state === "failed") {
      await tx.update(payments).set({ status: "failed", failureReason: result.message ?? "Payment failed" }).where(eq(payments.id, p.id));
      await logEvent(tx, { paymentId: p.id, type: "status_change", from: p.status, to: "failed", actorId, data: { message: result.message } });
      await notify({ userId: p.userId, type: "payment", title: "Payment not completed", body: `Your payment ${p.reference} for ${p.description} was not completed. You can try again.`, link: `/pay/${p.reference}` }, tx);
      return { ...p, status: "failed" as const };
    }
    return p; // pending / unknown: leave as is
  });
}

/** Activate the purchased service. Runs inside the same transaction as the status change. */
async function activateService(tx: Tx, p: Payment) {
  if (p.serviceActivatedAt) return;
  const label = PAYMENT_PURPOSE_LABELS[p.purpose];

  if (p.purpose === "listing_fee" && p.propertyId) {
    const settings = await getSettings();
    const [prop] = await tx.select().from(properties).where(eq(properties.id, p.propertyId));
    if (prop) {
      const nextStatus = prop.status === "draft" || prop.status === "rejected" ? (settings.requireListingReview ? "pending_review" : prop.status) : prop.status;
      await tx.update(properties).set({ listingFeePaid: true, status: nextStatus }).where(eq(properties.id, prop.id));
      if (nextStatus === "pending_review" && prop.status !== "pending_review") {
        await notifyAdmins({ type: "listing", title: "New listing awaiting review", body: `"${prop.title}" was submitted after the listing fee was paid.`, link: `/admin/properties/${prop.id}` }, tx);
      }
    }
  }

  if (p.purpose === "featured_listing" && p.propertyId && p.chargeId) {
    const days = await tx.execute<{ duration_days: number | null }>(sql`select duration_days from platform_charges where id = ${p.chargeId}`);
    const d = days.rows[0]?.duration_days ?? 30;
    await tx.execute(sql`
      update properties
      set featured_until = greatest(coalesce(featured_until, now()), now()) + make_interval(days => ${d})
      where id = ${p.propertyId}
    `);
  }

  if (p.purpose === "booking_fee" && p.bookingId) {
    const [b] = await tx.select().from(bookings).where(eq(bookings.id, p.bookingId));
    if (b && b.status === "awaiting_payment") {
      await tx.update(bookings).set({ status: "confirmed", confirmedAt: new Date() }).where(eq(bookings.id, b.id));
      await notify(
        [
          { userId: b.studentId, type: "booking", title: "Booking confirmed", body: `Your booking ${b.reference} is confirmed. Your booking fee payment was received.`, link: `/student/bookings/${b.id}` },
          { userId: b.landlordId, type: "booking", title: "Booking confirmed and paid", body: `Booking ${b.reference} has been paid and is now confirmed.`, link: `/landlord/bookings` },
        ],
        tx,
      );
    } else {
      // Paid after the booking was cancelled/expired: flag for admin refund handling.
      await tx.update(payments).set({ metadata: sql`${payments.metadata} || '{"needsReview": true, "reason": "booking_not_awaiting_payment"}'::jsonb` }).where(eq(payments.id, p.id));
      await notifyAdmins({ type: "payment", title: "Payment needs review", body: `Payment ${p.reference} succeeded but booking ${b?.reference ?? ""} is ${b?.status ?? "missing"}. A refund may be required.`, link: `/admin/payments/${p.id}` }, tx);
    }
  }

  await tx.update(payments).set({ serviceActivatedAt: new Date() }).where(eq(payments.id, p.id));
  await logEvent(tx, { paymentId: p.id, type: "service_activated", data: { purpose: p.purpose } });
  await notify({ userId: p.userId, type: "payment", title: "Payment confirmed", body: `We received K${p.amount.toFixed(2)} for ${label.toLowerCase()} (ref ${p.reference}).`, link: `/pay/${p.reference}` }, tx);
}

/* ------------------------------------------------------------------ */
/* Webhooks                                                            */
/* ------------------------------------------------------------------ */

export async function handleProviderWebhook(rawBody: string, headers: Headers, url: URL) {
  const provider = getPaymentProvider();
  const parsed = provider.parseWebhook(rawBody, headers);
  const refFromUrl = url.searchParams.get("ref");
  const reference = refFromUrl ?? parsed.reference;
  const tokenValid = reference ? verifyCallbackToken(reference, url.searchParams.get("token")) : false;

  // Only authenticated callbacks share a dedupe key. Rejected attempts get a unique key so a forged
  // request can never pre-empt (and suppress) a later genuine callback with the same body.
  const eventKey = tokenValid
    ? crypto.createHash("sha256").update(`valid|${reference}|${rawBody}`).digest("hex")
    : `rejected:${crypto.randomUUID()}`;
  const inserted = await db
    .insert(paymentWebhookEvents)
    .values({
      provider: provider.name,
      eventKey,
      paymentReference: reference,
      payload: parsed.payload ?? {},
      signatureValid: parsed.signatureValid,
    })
    .onConflictDoNothing()
    .returning();

  if (!inserted.length) return { status: "duplicate" as const };
  const event = inserted[0]!;

  if (!reference || !tokenValid || (parsed.reference && refFromUrl && parsed.reference !== refFromUrl)) {
    await db.update(paymentWebhookEvents).set({ processed: true, processedAt: new Date(), error: "Rejected: missing reference or invalid callback token" }).where(eq(paymentWebhookEvents.id, event.id));
    return { status: "rejected" as const };
  }

  try {
    const [p] = await db.select({ id: payments.id }).from(payments).where(eq(payments.reference, reference)).limit(1);
    if (p) await logEvent(db, { paymentId: p.id, type: "webhook_received", data: { eventId: event.id } });
    // Never trust the payload's status: verify with the provider.
    const result = await verifyPayment(reference, "webhook");
    await db.update(paymentWebhookEvents).set({ processed: true, processedAt: new Date(), error: result ? null : "Payment not found" }).where(eq(paymentWebhookEvents.id, event.id));
    return { status: "processed" as const, paymentStatus: result?.status ?? null };
  } catch (err) {
    await db.update(paymentWebhookEvents).set({ error: String(err).slice(0, 1000) }).where(eq(paymentWebhookEvents.id, event.id));
    throw err;
  }
}

/* ------------------------------------------------------------------ */
/* Maintenance & admin reconciliation                                  */
/* ------------------------------------------------------------------ */

export async function expireStalePayments() {
  // Re-check processing payments first, then expire anything past its window.
  const open = await db
    .select({ reference: payments.reference })
    .from(payments)
    .where(and(eq(payments.status, "processing"), lt(payments.updatedAt, new Date(Date.now() - 2 * 60_000))))
    .limit(50);
  for (const o of open) await verifyPayment(o.reference, "cron");

  const expired = await db
    .update(payments)
    .set({ status: "expired" })
    .where(and(eq(payments.status, "pending"), lt(payments.expiresAt, new Date())))
    .returning({ id: payments.id });
  for (const e of expired) await logEvent(db, { paymentId: e.id, type: "status_change", from: "pending", to: "expired", data: { source: "cron" } });
  return { rechecked: open.length, expired: expired.length };
}

export async function adminResolvePayment(
  paymentId: string,
  adminId: string,
  action: "mark_failed" | "mark_cancelled" | "mark_successful",
  note: string,
) {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select id from payments where id = ${paymentId} for update`);
    const [p] = await tx.select().from(payments).where(eq(payments.id, paymentId));
    if (!p) throw new Error("Payment not found");
    if (!OPEN_STATUSES.includes(p.status) && !(action === "mark_successful" && (p.status === "failed" || p.status === "expired")))
      throw new Error(`Payment is already ${p.status}`);
    const to: Status = action === "mark_failed" ? "failed" : action === "mark_cancelled" ? "cancelled" : "successful";
    const now = new Date();
    await tx
      .update(payments)
      .set({
        status: to,
        ...(to === "successful" ? { paidAt: now, verifiedAt: now } : { failureReason: note }),
        metadata: sql`${payments.metadata} || ${JSON.stringify({ manualReconciliation: { by: adminId, note, at: now.toISOString() } })}::jsonb`,
      })
      .where(eq(payments.id, p.id));
    await logEvent(tx, { paymentId: p.id, type: "manual_reconciliation", from: p.status, to, actorId: adminId, data: { note } });
    if (to === "successful") await activateService(tx, { ...p, status: "successful" });
    return to;
  });
}
