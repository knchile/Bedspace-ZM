import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { payments } from "@/db/schema";
import type { InitiateCardInput, InitiateMobileMoneyInput, InitiateResult, ParsedWebhook, PaymentProvider, ProviderStatusResult } from "./types";

/**
 * DEVELOPMENT / AUTOMATED-TEST PROVIDER — moves no money.
 * Enabled only with PAYMENT_PROVIDER=mock and refused on Vercel production.
 * Every screen shows a "TEST MODE" banner when this provider is active.
 *
 * Outcomes are driven by the payer phone number (mirrors common sandbox conventions):
 *   ...0001 → successful   ...0002 → failed   anything else → stays pending
 * A pending mock payment can be completed from the payment page's
 * "simulate provider" controls (dev only), which call the real webhook endpoint.
 */
export class MockProvider implements PaymentProvider {
  readonly name = "mock";
  readonly environment = "test" as const;
  readonly supportsCard = false;

  configurationStatus(): { ok: true } | { ok: false; reason: string } {
    if (process.env.VERCEL_ENV === "production") return { ok: false, reason: "The mock provider is not allowed in production." };
    return { ok: true };
  }

  async initiateMobileMoney(input: InitiateMobileMoneyInput): Promise<InitiateResult> {
    return { accepted: true, providerTransactionId: `MOCK-${input.reference}`, message: "Test prompt sent", raw: { mock: true } };
  }

  async initiateCard(_input: InitiateCardInput): Promise<InitiateResult> {
    return { accepted: false, message: "Card payments are not available in test mode.", raw: null };
  }

  async checkStatus(reference: string): Promise<ProviderStatusResult> {
    const [p] = await db.select().from(payments).where(eq(payments.reference, reference)).limit(1);
    if (!p) return { state: "unknown", raw: { mock: true, reason: "not found" } };
    const forced = (p.metadata as Record<string, unknown>).mockOutcome as string | undefined;
    const phone = p.payerPhone ?? "";
    const state = forced === "successful" || forced === "failed" ? forced : phone.endsWith("0001") ? "successful" : phone.endsWith("0002") ? "failed" : "pending";
    return {
      state,
      amount: p.amount,
      currency: p.currency,
      providerTransactionId: `MOCK-${reference}`,
      message: `Mock provider: ${state}`,
      raw: { mock: true, state },
    };
  }

  parseWebhook(rawBody: string): ParsedWebhook {
    let payload: unknown = null;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      payload = {};
    }
    const ref = (payload as { referenceId?: string })?.referenceId ?? null;
    return { reference: ref, signatureValid: null, payload };
  }
}
