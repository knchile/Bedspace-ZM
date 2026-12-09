import { describe, expect, it } from "vitest";
import { generalSettingsSchema, propertySchema, registerSchema } from "@/lib/validation";
import { normalizeZambianPhone, slugify, formatKwacha } from "@/lib/utils";
import { normaliseProviderState } from "@/server/payments/types";

const baseProperty = {
  title: "Self-contained room near UNZA",
  description: "A clean, secure self-contained room with constant water and a short walk to campus.",
  category: "self_contained", occupancyType: "single", genderPolicy: "any", province: "Lusaka", town: "Lusaka", area: "Kalingalinga",
  priceMonthly: "1500", totalRooms: "4", availableRooms: "2", bathroomType: "private",
  latitude: "", longitude: "", distanceKm: "", depositAmount: "", availableFrom: "", institutionId: "",
};

describe("validation", () => {
  it("treats absent checkboxes as false (unchecked boxes are not submitted)", () => {
    const r = generalSettingsSchema.safeParse({ contactEmail: "a@b.co", contactPhone: "0977123456", whatsappNumber: "0977123456", paymentWindowHours: "48" });
    expect(r.success).toBe(true);
    expect(r.success && r.data.requireListingReview).toBe(false);
  });
  it("accepts a property with optional fields blank and unchecked amenities", () => {
    const r = propertySchema.safeParse(baseProperty);
    expect(r.success).toBe(true);
    if (r.success) { expect(r.data.hasWifi).toBe(false); expect(r.data.latitude).toBeUndefined(); }
  });
  it("rejects more available rooms than total rooms", () => {
    expect(propertySchema.safeParse({ ...baseProperty, availableRooms: "9" }).success).toBe(false);
  });
  it("rejects coordinates outside Zambia", () => {
    expect(propertySchema.safeParse({ ...baseProperty, latitude: "51.5", longitude: "-0.1" }).success).toBe(false);
  });
  it("never allows self-registration as admin", () => {
    const r = registerSchema.safeParse({ name: "Eve Hacker", email: "e@x.co", phone: "0977123456", password: "Password123", confirmPassword: "Password123", role: "admin", acceptTerms: "on" });
    expect(r.success).toBe(false);
  });
});

describe("utils", () => {
  it("normalises Zambian mobile numbers", () => {
    expect(normalizeZambianPhone("0977 123 456")).toBe("260977123456");
    expect(normalizeZambianPhone("+260 966-123-456")).toBe("260966123456");
    expect(normalizeZambianPhone("12345")).toBeNull();
  });
  it("slugifies titles", () => expect(slugify("UNZA – Great East Road!")).toBe("unza-great-east-road"));
  it("formats Kwacha", () => expect(formatKwacha(1500)).toMatch(/K\s?1,500/));
});

describe("payment state normalisation", () => {
  it("maps provider wording conservatively", () => {
    expect(normaliseProviderState("Successful")).toBe("successful");
    expect(normaliseProviderState("FAILED")).toBe("failed");
    expect(normaliseProviderState("Pending")).toBe("pending");
    // Anything unrecognised must never be treated as paid
    expect(normaliseProviderState("ok")).toBe("unknown");
    expect(normaliseProviderState(undefined)).toBe("unknown");
  });
});
