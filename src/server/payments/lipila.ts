import "server-only";
import {
  normaliseProviderState,
  type InitiateCardInput,
  type InitiateMobileMoneyInput,
  type InitiateResult,
  type ParsedWebhook,
  type PaymentProvider,
  type ProviderStatusResult,
} from "./types";

/**
 * Lipila payment gateway adapter.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * IMPORTANT — integration status
 * The official Lipila API reference (https://docs.lipila.dev) could not be
 * accessed while this adapter was written. To avoid inventing an API:
 *
 *  • Base URL, endpoint paths and the authentication header are NOT
 *    hard-coded. They must be copied from the official documentation into
 *    environment variables (see .env.example).
 *  • Request field names below follow Lipila's published Flutter SDK
 *    (pub.dev/packages/lipila_flutter): referenceId, amount, accountNumber,
 *    currency, narration, callbackUrl, plus customer info for cards.
 *    Confirm the exact JSON field names against the official docs before going live.
 *  • The provider stays DISABLED until LIPILA_INTEGRATION_VERIFIED=true is set
 *    by the person who has confirmed the details against the official docs.
 *  • Inbound callbacks are never trusted on their own. Every callback triggers
 *    a server-to-server status check (checkStatus) and only that result can
 *    mark a payment successful. No webhook signature scheme is assumed: none
 *    was documented in the sources available.
 * ─────────────────────────────────────────────────────────────────────────
 */

type LipilaEnv = {
  apiKey?: string;
  baseUrl?: string;
  authHeader?: string;
  authPrefix?: string;
  collectionPath?: string;
  cardCollectionPath?: string;
  statusPath?: string;
  environment: "sandbox" | "live";
  verified: boolean;
};

function readEnv(): LipilaEnv {
  return {
    apiKey: process.env.LIPILA_API_KEY,
    baseUrl: process.env.LIPILA_BASE_URL?.replace(/\/$/, ""),
    authHeader: process.env.LIPILA_AUTH_HEADER,
    authPrefix: process.env.LIPILA_AUTH_PREFIX ?? "",
    collectionPath: process.env.LIPILA_MOBILE_COLLECTION_PATH,
    cardCollectionPath: process.env.LIPILA_CARD_COLLECTION_PATH,
    statusPath: process.env.LIPILA_COLLECTION_STATUS_PATH,
    environment: process.env.LIPILA_ENVIRONMENT === "live" ? "live" : "sandbox",
    verified: process.env.LIPILA_INTEGRATION_VERIFIED === "true",
  };
}

function pick(obj: unknown, ...keys: string[]): unknown {
  if (!obj || typeof obj !== "object") return undefined;
  const rec = obj as Record<string, unknown>;
  for (const k of keys) {
    if (rec[k] !== undefined) return rec[k];
  }
  // Responses are sometimes wrapped in { data: {...} }
  if (rec.data && typeof rec.data === "object") return pick(rec.data, ...keys);
  return undefined;
}

export class LipilaProvider implements PaymentProvider {
  readonly name = "lipila";
  private env = readEnv();
  get environment() {
    return this.env.environment;
  }
  get supportsCard() {
    return Boolean(this.env.cardCollectionPath);
  }

  configurationStatus(): { ok: true } | { ok: false; reason: string } {
    const e = this.env;
    const missing = [
      !e.apiKey && "LIPILA_API_KEY",
      !e.baseUrl && "LIPILA_BASE_URL",
      !e.authHeader && "LIPILA_AUTH_HEADER",
      !e.collectionPath && "LIPILA_MOBILE_COLLECTION_PATH",
      !e.statusPath && "LIPILA_COLLECTION_STATUS_PATH",
    ].filter(Boolean);
    if (missing.length) return { ok: false, reason: `Missing configuration: ${missing.join(", ")}` };
    if (!e.verified)
      return {
        ok: false,
        reason: "LIPILA_INTEGRATION_VERIFIED is not 'true'. Confirm the endpoints against the official Lipila documentation first.",
      };
    if (e.environment === "live" && e.apiKey!.startsWith("lsk_"))
      return { ok: false, reason: "A sandbox key (lsk_) is configured while LIPILA_ENVIRONMENT=live." };
    return { ok: true };
  }

  private headers(): HeadersInit {
    const e = this.env;
    return {
      "Content-Type": "application/json",
      Accept: "application/json",
      [e.authHeader!]: `${e.authPrefix ? `${e.authPrefix} ` : ""}${e.apiKey}`,
    };
  }

  private async request(path: string, init: { method: "GET" | "POST"; body?: unknown; extraHeaders?: Record<string, string> }) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20_000);
    try {
      const res = await fetch(`${this.env.baseUrl}${path}`, {
        method: init.method,
        headers: { ...this.headers(), ...(init.extraHeaders ?? {}) },
        body: init.body ? JSON.stringify(init.body) : undefined,
        signal: ctrl.signal,
        cache: "no-store",
      });
      const text = await res.text();
      let json: unknown = null;
      try {
        json = text ? JSON.parse(text) : null;
      } catch {
        json = { nonJsonBody: text.slice(0, 2000) };
      }
      return { ok: res.ok, status: res.status, json };
    } finally {
      clearTimeout(timer);
    }
  }

  async initiateMobileMoney(input: InitiateMobileMoneyInput): Promise<InitiateResult> {
    const body = {
      referenceId: input.reference,
      amount: input.amount,
      narration: input.narration,
      accountNumber: input.phone,
      currency: input.currency,
      callbackUrl: input.callbackUrl,
    };
    const res = await this.request(this.env.collectionPath!, {
      method: "POST",
      body,
      extraHeaders: { callbackUrl: input.callbackUrl },
    });
    const status = normaliseProviderState(pick(res.json, "status"));
    return {
      accepted: res.ok && status !== "failed",
      providerTransactionId: (pick(res.json, "identifier", "transactionId", "id") as string | undefined) ?? undefined,
      message: (pick(res.json, "message") as string | undefined) ?? (res.ok ? undefined : `HTTP ${res.status}`),
      raw: { httpStatus: res.status, body: res.json },
    };
  }

  async initiateCard(input: InitiateCardInput): Promise<InitiateResult> {
    if (!this.env.cardCollectionPath) {
      return { accepted: false, message: "Card payments are not configured.", raw: null };
    }
    const body = {
      collectionRequest: {
        referenceId: input.reference,
        amount: input.amount,
        narration: input.narration,
        currency: input.currency,
        callbackUrl: input.callbackUrl,
        redirectUrl: input.redirectUrl,
      },
      customerInfo: {
        firstName: input.customer.firstName,
        lastName: input.customer.lastName,
        email: input.customer.email,
        phoneNumber: input.customer.phone,
        city: input.customer.city ?? "Lusaka",
        country: "ZM",
      },
    };
    const res = await this.request(this.env.cardCollectionPath, {
      method: "POST",
      body,
      extraHeaders: { callbackUrl: input.callbackUrl },
    });
    const redirectUrl = pick(res.json, "cardRedirectionUrl", "redirectUrl", "checkoutUrl") as string | undefined;
    let safeRedirect: string | undefined;
    try {
      if (redirectUrl && new URL(redirectUrl).protocol === "https:") safeRedirect = redirectUrl;
    } catch {
      safeRedirect = undefined;
    }
    return {
      accepted: res.ok && Boolean(safeRedirect),
      redirectUrl: safeRedirect,
      providerTransactionId: (pick(res.json, "identifier", "transactionId") as string | undefined) ?? undefined,
      message: (pick(res.json, "message") as string | undefined) ?? (res.ok ? undefined : `HTTP ${res.status}`),
      raw: { httpStatus: res.status, body: res.json },
    };
  }

  async checkStatus(reference: string): Promise<ProviderStatusResult> {
    const path = this.env.statusPath!.includes("{referenceId}")
      ? this.env.statusPath!.replace("{referenceId}", encodeURIComponent(reference))
      : `${this.env.statusPath}${this.env.statusPath!.includes("?") ? "&" : "?"}referenceId=${encodeURIComponent(reference)}`;
    const res = await this.request(path, { method: "GET" });
    if (!res.ok) return { state: "unknown", message: `HTTP ${res.status}`, raw: res.json };
    const returnedRef = pick(res.json, "referenceId", "reference") as string | undefined;
    if (returnedRef && returnedRef !== reference) {
      return { state: "unknown", message: "Reference mismatch in status response", raw: res.json };
    }
    const amount = Number(pick(res.json, "amount"));
    return {
      state: normaliseProviderState(pick(res.json, "status")),
      amount: Number.isFinite(amount) ? amount : undefined,
      currency: (pick(res.json, "currency") as string | undefined) ?? undefined,
      providerTransactionId: (pick(res.json, "identifier", "transactionId") as string | undefined) ?? undefined,
      message: (pick(res.json, "message") as string | undefined) ?? undefined,
      raw: res.json,
    };
  }

  parseWebhook(rawBody: string): ParsedWebhook {
    let payload: unknown = null;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      payload = { nonJsonBody: rawBody.slice(0, 5000) };
    }
    const reference = (pick(payload, "referenceId", "reference") as string | undefined) ?? null;
    return { reference, signatureValid: null, payload };
  }
}
