export type ProviderPaymentState = "successful" | "failed" | "pending" | "unknown";

export type ProviderStatusResult = {
  state: ProviderPaymentState;
  amount?: number;
  currency?: string;
  providerTransactionId?: string;
  message?: string;
  raw: unknown;
};

export type InitiateMobileMoneyInput = {
  reference: string;
  amount: number;
  currency: string;
  phone: string; // 2609XXXXXXXX
  narration: string;
  callbackUrl: string;
};

export type InitiateCardInput = {
  reference: string;
  amount: number;
  currency: string;
  narration: string;
  callbackUrl: string;
  redirectUrl: string;
  customer: { firstName: string; lastName: string; email: string; phone: string; city?: string };
};

export type InitiateResult = {
  accepted: boolean;
  providerTransactionId?: string;
  redirectUrl?: string;
  message?: string;
  raw: unknown;
};

export type ParsedWebhook = {
  /** Our payment reference, if the payload contains one. */
  reference: string | null;
  /** null = provider does not document a signature mechanism. */
  signatureValid: boolean | null;
  payload: unknown;
};

export interface PaymentProvider {
  readonly name: string;
  readonly environment: "sandbox" | "live" | "test";
  readonly supportsCard: boolean;
  configurationStatus(): { ok: true } | { ok: false; reason: string };
  initiateMobileMoney(input: InitiateMobileMoneyInput): Promise<InitiateResult>;
  initiateCard(input: InitiateCardInput): Promise<InitiateResult>;
  /** Authoritative server-to-server status check. The ONLY basis for marking a payment successful. */
  checkStatus(reference: string): Promise<ProviderStatusResult>;
  parseWebhook(rawBody: string, headers: Headers): ParsedWebhook;
}

export class PaymentsUnavailableError extends Error {}

/** Map provider status strings to our states. Unknown values are never treated as success. */
export function normaliseProviderState(value: unknown): ProviderPaymentState {
  const s = String(value ?? "").trim().toLowerCase();
  if (["successful", "success", "succeeded", "completed", "complete", "paid"].includes(s)) return "successful";
  if (["failed", "failure", "declined", "rejected", "cancelled", "canceled", "expired", "error"].includes(s)) return "failed";
  if (["pending", "processing", "initiated", "queued", "in_progress", "inprogress"].includes(s)) return "pending";
  return "unknown";
}
