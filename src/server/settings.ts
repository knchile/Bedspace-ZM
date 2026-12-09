import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { platformCharges, platformSettings } from "@/db/schema";
import { SITE } from "@/lib/constants";

export type GeneralSettings = {
  contactEmail: string;
  contactPhone: string;
  whatsappNumber: string;
  paymentWindowHours: number;
  requireListingReview: boolean;
};

export const DEFAULT_SETTINGS: GeneralSettings = {
  contactEmail: SITE.supportEmail,
  contactPhone: "260970000000",
  whatsappNumber: "260970000000",
  paymentWindowHours: 48,
  requireListingReview: true,
};

export async function getSettings(): Promise<GeneralSettings> {
  const [row] = await db.select().from(platformSettings).where(eq(platformSettings.key, "general")).limit(1);
  return { ...DEFAULT_SETTINGS, ...((row?.value as Partial<GeneralSettings>) ?? {}) };
}

export async function getCharge(code: string) {
  const [row] = await db.select().from(platformCharges).where(eq(platformCharges.code, code)).limit(1);
  return row ?? null;
}

/** Returns the charge only when it is active and has a positive amount. */
export async function getActiveCharge(code: string) {
  const c = await getCharge(code);
  return c && c.isActive && c.amount > 0 ? c : null;
}
