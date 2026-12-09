import "server-only";
import { LipilaProvider } from "./lipila";
import { MockProvider } from "./mock";
import type { PaymentProvider } from "./types";

export function getPaymentProvider(): PaymentProvider {
  const name = (process.env.PAYMENT_PROVIDER ?? "lipila").toLowerCase();
  if (name === "mock") return new MockProvider();
  return new LipilaProvider();
}

export function paymentsAvailability() {
  const provider = getPaymentProvider();
  const status = provider.configurationStatus();
  return {
    provider: provider.name,
    environment: provider.environment,
    supportsCard: provider.supportsCard,
    available: status.ok,
    reason: status.ok ? null : status.reason,
    testMode: provider.name === "mock" || provider.environment === "sandbox",
  };
}
