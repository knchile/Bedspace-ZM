import { z } from "zod";
import { CATEGORY_KEYS, PROVINCES } from "./constants";
import { normalizeZambianPhone } from "./utils";

const trimmed = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(min, `${label} must be at least ${min} characters`)
    .max(max, `${label} must be at most ${max} characters`);

export const phoneSchema = z
  .string()
  .trim()
  .transform((v, ctx) => {
    const n = normalizeZambianPhone(v);
    if (!n) {
      ctx.addIssue({ code: "custom", message: "Enter a valid Zambian phone number, e.g. 0971234567" });
      return z.NEVER;
    }
    return n;
  });

const optionalPhone = z
  .string()
  .trim()
  .optional()
  .transform((v, ctx) => {
    if (!v) return null;
    const n = normalizeZambianPhone(v);
    if (!n) {
      ctx.addIssue({ code: "custom", message: "Enter a valid Zambian phone number" });
      return z.NEVER;
    }
    return n;
  });

// Unchecked checkboxes are simply absent from FormData, so the key must be optional (zod 4
// does not treat a union containing z.undefined() as an optional object key).
const checkbox = z
  .union([z.literal("on"), z.literal("true"), z.literal("false"), z.boolean(), z.null()])
  .optional()
  .transform((v) => v === true || v === "on" || v === "true");

const optionalUuid = z
  .string()
  .optional()
  .transform((v) => (v ? v : null))
  .pipe(z.uuid().nullable());

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(100)
  .regex(/[A-Za-z]/, "Password must contain a letter")
  .regex(/\d/, "Password must contain a number");

export const loginSchema = z.object({
  email: z.email("Enter a valid email").max(255),
  password: z.string().min(1, "Password is required").max(100),
});

export const registerSchema = z
  .object({
    name: trimmed(2, 120, "Name"),
    email: z.email("Enter a valid email").max(255),
    phone: phoneSchema,
    role: z.enum(["student", "landlord"]),
    password: passwordSchema,
    confirmPassword: z.string(),
    institutionId: optionalUuid,
    acceptTerms: checkbox.refine((v) => v, "You must accept the terms"),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export const studentProfileSchema = z.object({
  name: trimmed(2, 120, "Name"),
  phone: phoneSchema,
  whatsapp: optionalPhone,
  institutionId: optionalUuid,
  programme: z.string().trim().max(150).optional().transform((v) => v || null),
  yearOfStudy: z.coerce.number().int().min(1).max(8).optional().or(z.literal("").transform(() => undefined)),
  gender: z.enum(["male", "female", "prefer_not"]).optional().or(z.literal("").transform(() => undefined)),
  bio: z.string().trim().max(500).optional().transform((v) => v || null),
});

export const landlordProfileSchema = z.object({
  name: trimmed(2, 120, "Name"),
  phone: phoneSchema,
  whatsapp: optionalPhone,
  businessName: z.string().trim().max(150).optional().transform((v) => v || null),
  province: z.enum(PROVINCES).optional().or(z.literal("").transform(() => undefined)),
  town: z.string().trim().max(80).optional().transform((v) => v || null),
  bio: z.string().trim().max(1000).optional().transform((v) => v || null),
});

export const propertySchema = z
  .object({
    title: trimmed(8, 150, "Title"),
    description: trimmed(40, 5000, "Description"),
    category: z.enum(CATEGORY_KEYS as [string, ...string[]]),
    occupancyType: z.enum(["single", "shared", "both"]),
    genderPolicy: z.enum(["any", "male", "female"]),
    province: z.enum(PROVINCES),
    town: trimmed(2, 80, "Town"),
    area: trimmed(2, 120, "Area / neighbourhood"),
    address: z.string().trim().max(300).optional().transform((v) => v || null),
    latitude: z.coerce.number().min(-18.5).max(-8).optional().or(z.literal("").transform(() => undefined)),
    longitude: z.coerce.number().min(21).max(34).optional().or(z.literal("").transform(() => undefined)),
    institutionId: optionalUuid,
    distanceKm: z.coerce.number().min(0).max(100).optional().or(z.literal("").transform(() => undefined)),
    priceMonthly: z.coerce.number().int("Use whole Kwacha").min(50, "Price looks too low").max(100000),
    depositAmount: z.coerce.number().int().min(0).max(200000).optional().or(z.literal("").transform(() => undefined)),
    totalRooms: z.coerce.number().int().min(1).max(500),
    availableRooms: z.coerce.number().int().min(0).max(500),
    availableFrom: z.iso.date().optional().or(z.literal("").transform(() => undefined)),
    furnished: checkbox,
    hasElectricity: checkbox,
    hasWater: checkbox,
    hasWifi: checkbox,
    bathroomType: z.enum(["private", "shared"]),
    amenityIds: z.array(z.uuid()).max(40).default([]),
  })
  .refine((d) => d.availableRooms <= d.totalRooms, {
    path: ["availableRooms"],
    message: "Available rooms cannot exceed total rooms",
  });
export type PropertyInput = z.infer<typeof propertySchema>;

export const enquirySchema = z.object({
  propertyId: z.uuid(),
  message: trimmed(10, 2000, "Message"),
});

export const enquiryReplySchema = z.object({
  enquiryId: z.uuid(),
  body: trimmed(1, 2000, "Message"),
});

export const bookingRequestSchema = z.object({
  propertyId: z.uuid(),
  moveInDate: z.iso.date().refine((d) => new Date(d) >= new Date(new Date().toDateString()), "Move-in date cannot be in the past"),
  durationMonths: z.coerce.number().int().min(1).max(24),
  message: z.string().trim().max(1000).optional().transform((v) => v || null),
});

export const verificationSchema = z.object({
  fullName: trimmed(3, 150, "Full name"),
  phone: phoneSchema,
  idType: z.enum(["nrc", "passport"]),
  idNumber: z
    .string()
    .trim()
    .min(5)
    .max(40)
    .regex(/^[A-Za-z0-9/\- ]+$/, "ID number contains invalid characters"),
  propertyLocation: trimmed(5, 500, "Property location"),
  notes: z.string().trim().max(1000).optional().transform((v) => v || null),
});

export const reportSchema = z.object({
  propertyId: z.uuid(),
  reason: z.enum(["scam", "wrong_info", "unavailable", "unsafe", "duplicate", "other"]),
  details: trimmed(10, 2000, "Details"),
});

export const reviewSchema = z.object({
  propertyId: z.uuid(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: trimmed(10, 1500, "Review"),
});

export const institutionSchema = z.object({
  name: trimmed(3, 200, "Name"),
  shortName: z.string().trim().max(30).optional().transform((v) => v || null),
  type: z.enum(["university", "college", "other"]),
  province: z.enum(PROVINCES),
  town: trimmed(2, 80, "Town"),
  latitude: z.coerce.number().min(-18.5).max(-8).optional().or(z.literal("").transform(() => undefined)),
  longitude: z.coerce.number().min(21).max(34).optional().or(z.literal("").transform(() => undefined)),
  website: z.url().optional().or(z.literal("").transform(() => undefined)),
  isActive: checkbox,
});

export const chargeSchema = z.object({
  id: z.uuid(),
  name: trimmed(3, 120, "Name"),
  description: z.string().trim().max(500).optional().transform((v) => v || null),
  amount: z.coerce.number().min(0).max(1_000_000),
  durationDays: z.coerce.number().int().min(1).max(365).optional().or(z.literal("").transform(() => undefined)),
  isActive: checkbox,
});

export const newChargeSchema = z.object({
  code: z.string().trim().min(3).max(50).regex(/^[a-z0-9_]+$/, "Use lowercase letters, numbers and underscores"),
  name: trimmed(3, 120, "Name"),
  description: z.string().trim().max(500).optional().transform((v) => v || null),
  amount: z.coerce.number().min(1).max(1_000_000),
});

export const generalSettingsSchema = z.object({
  contactEmail: z.email(),
  contactPhone: phoneSchema,
  whatsappNumber: phoneSchema,
  paymentWindowHours: z.coerce.number().int().min(1).max(168),
  requireListingReview: checkbox,
});

export const mobileMoneyPaySchema = z.object({
  reference: z.string().min(5).max(40),
  phone: phoneSchema,
});

/** Convert FormData into a plain object, collecting repeated keys into arrays. */
export function formToObject(fd: FormData, arrayKeys: string[] = []) {
  const out: Record<string, unknown> = {};
  for (const key of new Set(fd.keys())) {
    if (key.startsWith("$ACTION")) continue;
    out[key] = arrayKeys.includes(key) ? fd.getAll(key).map(String) : fd.get(key);
  }
  for (const k of arrayKeys) if (!(k in out)) out[k] = [];
  return out;
}

export type ActionState = {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string[] | undefined>;
  redirectTo?: string;
};

export function fieldErrors(err: z.ZodError): ActionState {
  return { ok: false, message: "Please correct the highlighted fields.", errors: z.flattenError(err).fieldErrors as Record<string, string[]> };
}
