import { sql } from "drizzle-orm";
import {
  pgTable,
  pgEnum,
  uuid,
  text,
  varchar,
  integer,
  boolean,
  timestamp,
  numeric,
  jsonb,
  doublePrecision,
  date,
  primaryKey,
  index,
  uniqueIndex,
  check,
} from "drizzle-orm/pg-core";

/* ------------------------------------------------------------------ */
/* Enums                                                               */
/* ------------------------------------------------------------------ */

export const userRole = pgEnum("user_role", ["student", "landlord", "admin"]);
export const userStatus = pgEnum("user_status", ["active", "suspended"]);
export const verificationStatus = pgEnum("verification_status", [
  "unverified",
  "pending",
  "verified",
  "rejected",
]);
export const institutionType = pgEnum("institution_type", [
  "university",
  "college",
  "other",
]);
export const propertyCategory = pgEnum("property_category", [
  "hostel",
  "single_room",
  "shared_room",
  "bedsitter",
  "self_contained",
  "boarding_house",
  "shared_apartment",
  "student_house",
]);
export const occupancyType = pgEnum("occupancy_type", ["single", "shared", "both"]);
export const bathroomType = pgEnum("bathroom_type", ["private", "shared"]);
export const genderPolicy = pgEnum("gender_policy", ["any", "male", "female"]);
export const propertyStatus = pgEnum("property_status", [
  "draft",
  "pending_review",
  "published",
  "rejected",
  "suspended",
  "archived",
]);
export const bookingStatus = pgEnum("booking_status", [
  "pending",
  "accepted",
  "rejected",
  "awaiting_payment",
  "confirmed",
  "cancelled",
]);
export const enquiryStatus = pgEnum("enquiry_status", ["open", "replied", "closed"]);
export const paymentStatus = pgEnum("payment_status", [
  "pending",
  "processing",
  "successful",
  "failed",
  "cancelled",
  "expired",
]);
export const paymentPurpose = pgEnum("payment_purpose", [
  "listing_fee",
  "featured_listing",
  "booking_fee",
  "other",
]);
export const paymentMethod = pgEnum("payment_method", ["mobile_money", "card"]);
export const documentType = pgEnum("document_type", [
  "nrc",
  "passport",
  "title_deed",
  "lease_agreement",
  "authority_letter",
  "utility_bill",
  "other",
]);
export const reportStatus = pgEnum("report_status", [
  "open",
  "reviewing",
  "resolved",
  "dismissed",
]);
export const reviewStatus = pgEnum("review_status", ["published", "hidden"]);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/* ------------------------------------------------------------------ */
/* Users & profiles                                                    */
/* ------------------------------------------------------------------ */

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 120 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    phone: varchar("phone", { length: 20 }),
    passwordHash: text("password_hash").notNull(),
    role: userRole("role").notNull().default("student"),
    status: userStatus("status").notNull().default("active"),
    suspendedReason: text("suspended_reason"),
    image: text("image"),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("users_email_unique").on(sql`lower(${t.email})`),
    index("users_role_idx").on(t.role),
  ],
);

export const institutions = pgTable(
  "institutions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 200 }).notNull(),
    shortName: varchar("short_name", { length: 30 }),
    slug: varchar("slug", { length: 120 }).notNull(),
    type: institutionType("type").notNull().default("university"),
    province: varchar("province", { length: 60 }).notNull(),
    town: varchar("town", { length: 80 }).notNull(),
    latitude: doublePrecision("latitude"),
    longitude: doublePrecision("longitude"),
    website: text("website"),
    isActive: boolean("is_active").notNull().default(true),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("institutions_slug_unique").on(t.slug),
    index("institutions_town_idx").on(t.town),
  ],
);

export const studentProfiles = pgTable("student_profiles", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  institutionId: uuid("institution_id").references(() => institutions.id, {
    onDelete: "set null",
  }),
  programme: varchar("programme", { length: 150 }),
  yearOfStudy: integer("year_of_study"),
  gender: varchar("gender", { length: 20 }),
  whatsapp: varchar("whatsapp", { length: 20 }),
  bio: text("bio"),
  ...timestamps,
});

export const landlordProfiles = pgTable(
  "landlord_profiles",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    businessName: varchar("business_name", { length: 150 }),
    whatsapp: varchar("whatsapp", { length: 20 }),
    bio: text("bio"),
    province: varchar("province", { length: 60 }),
    town: varchar("town", { length: 80 }),
    // Only an administrator can move this to "verified" (see server/verification.ts).
    verificationStatus: verificationStatus("verification_status").notNull().default("unverified"),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [index("landlord_profiles_verification_idx").on(t.verificationStatus)],
);

/* ------------------------------------------------------------------ */
/* Landlord verification                                               */
/* ------------------------------------------------------------------ */

export const landlordVerifications = pgTable(
  "landlord_verifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    landlordId: uuid("landlord_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: verificationStatus("status").notNull().default("pending"),
    fullName: varchar("full_name", { length: 150 }).notNull(),
    phone: varchar("phone", { length: 20 }).notNull(),
    idType: documentType("id_type").notNull(),
    idNumber: varchar("id_number", { length: 40 }).notNull(),
    propertyLocation: text("property_location").notNull(),
    notes: text("notes"),
    reviewedById: uuid("reviewed_by_id").references(() => users.id, { onDelete: "set null" }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    reviewNotes: text("review_notes"),
    ...timestamps,
  },
  (t) => [
    index("landlord_verifications_landlord_idx").on(t.landlordId),
    index("landlord_verifications_status_idx").on(t.status),
  ],
);

/**
 * Private documents: identity documents, ownership proof, property documents.
 * Never served publicly; access only via /api/files/[id] with authorisation.
 */
export const verificationDocuments = pgTable(
  "verification_documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    verificationId: uuid("verification_id").references(() => landlordVerifications.id, {
      onDelete: "cascade",
    }),
    propertyId: uuid("property_id").references(() => properties.id, { onDelete: "cascade" }),
    docType: documentType("doc_type").notNull(),
    storageProvider: varchar("storage_provider", { length: 20 }).notNull(),
    storageKey: text("storage_key").notNull(),
    fileName: varchar("file_name", { length: 255 }).notNull(),
    mimeType: varchar("mime_type", { length: 100 }).notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("verification_documents_owner_idx").on(t.ownerId),
    index("verification_documents_verification_idx").on(t.verificationId),
    index("verification_documents_property_idx").on(t.propertyId),
  ],
);

/* ------------------------------------------------------------------ */
/* Properties                                                          */
/* ------------------------------------------------------------------ */

export const amenities = pgTable(
  "amenities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: varchar("slug", { length: 60 }).notNull(),
    name: varchar("name", { length: 80 }).notNull(),
    icon: varchar("icon", { length: 40 }).notNull().default("check"),
  },
  (t) => [uniqueIndex("amenities_slug_unique").on(t.slug)],
);

export const properties = pgTable(
  "properties",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    landlordId: uuid("landlord_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 150 }).notNull(),
    slug: varchar("slug", { length: 180 }).notNull(),
    description: text("description").notNull(),
    category: propertyCategory("category").notNull(),
    occupancyType: occupancyType("occupancy_type").notNull().default("single"),
    genderPolicy: genderPolicy("gender_policy").notNull().default("any"),
    province: varchar("province", { length: 60 }).notNull(),
    town: varchar("town", { length: 80 }).notNull(),
    area: varchar("area", { length: 120 }).notNull(),
    address: text("address"),
    latitude: doublePrecision("latitude"),
    longitude: doublePrecision("longitude"),
    institutionId: uuid("institution_id").references(() => institutions.id, {
      onDelete: "set null",
    }),
    distanceKm: numeric("distance_km", { precision: 5, scale: 1, mode: "number" }),
    priceMonthly: integer("price_monthly").notNull(), // whole Zambian Kwacha
    depositAmount: integer("deposit_amount"),
    totalRooms: integer("total_rooms").notNull().default(1),
    availableRooms: integer("available_rooms").notNull().default(0),
    availableFrom: date("available_from"),
    furnished: boolean("furnished").notNull().default(false),
    hasElectricity: boolean("has_electricity").notNull().default(true),
    hasWater: boolean("has_water").notNull().default(true),
    hasWifi: boolean("has_wifi").notNull().default(false),
    bathroomType: bathroomType("bathroom_type").notNull().default("shared"),
    status: propertyStatus("status").notNull().default("draft"),
    rejectionReason: text("rejection_reason"),
    listingFeePaid: boolean("listing_fee_paid").notNull().default(false),
    featuredUntil: timestamp("featured_until", { withTimezone: true }),
    viewCount: integer("view_count").notNull().default(0),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("properties_slug_unique").on(t.slug),
    index("properties_landlord_idx").on(t.landlordId),
    index("properties_status_idx").on(t.status),
    index("properties_town_idx").on(t.town),
    index("properties_institution_idx").on(t.institutionId),
    index("properties_price_idx").on(t.priceMonthly),
    index("properties_published_idx").on(t.publishedAt),
    check("properties_price_positive", sql`${t.priceMonthly} > 0`),
    check("properties_rooms_valid", sql`${t.availableRooms} >= 0 AND ${t.totalRooms} >= 1`),
    check("properties_available_lte_total", sql`${t.availableRooms} <= ${t.totalRooms}`),
  ],
);

export const propertyImages = pgTable(
  "property_images",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    storageProvider: varchar("storage_provider", { length: 20 }).notNull(),
    storageKey: text("storage_key").notNull(),
    width: integer("width"),
    height: integer("height"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("property_images_property_idx").on(t.propertyId, t.sortOrder)],
);

export const propertyAmenities = pgTable(
  "property_amenities",
  {
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    amenityId: uuid("amenity_id")
      .notNull()
      .references(() => amenities.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.propertyId, t.amenityId] })],
);

export const favourites = pgTable(
  "favourites",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.propertyId] })],
);

/* ------------------------------------------------------------------ */
/* Enquiries & bookings                                                */
/* ------------------------------------------------------------------ */

export const enquiries = pgTable(
  "enquiries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    landlordId: uuid("landlord_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    subject: varchar("subject", { length: 150 }).notNull(),
    status: enquiryStatus("status").notNull().default("open"),
    lastMessageAt: timestamp("last_message_at", { withTimezone: true }).notNull().defaultNow(),
    ...timestamps,
  },
  (t) => [
    index("enquiries_student_idx").on(t.studentId),
    index("enquiries_landlord_idx").on(t.landlordId),
    index("enquiries_property_idx").on(t.propertyId),
  ],
);

export const enquiryMessages = pgTable(
  "enquiry_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    enquiryId: uuid("enquiry_id")
      .notNull()
      .references(() => enquiries.id, { onDelete: "cascade" }),
    senderId: uuid("sender_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("enquiry_messages_enquiry_idx").on(t.enquiryId, t.createdAt)],
);

export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reference: varchar("reference", { length: 30 }).notNull(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "restrict" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    landlordId: uuid("landlord_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    moveInDate: date("move_in_date").notNull(),
    durationMonths: integer("duration_months").notNull().default(1),
    message: text("message"),
    status: bookingStatus("status").notNull().default("pending"),
    landlordNote: text("landlord_note"),
    // Snapshot of the booking fee applicable when the landlord accepted.
    bookingFee: numeric("booking_fee", { precision: 12, scale: 2, mode: "number" }),
    // True while this booking holds one of the property's available rooms.
    roomReserved: boolean("room_reserved").notNull().default(false),
    paymentDueAt: timestamp("payment_due_at", { withTimezone: true }),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    cancelledById: uuid("cancelled_by_id").references(() => users.id, { onDelete: "set null" }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("bookings_reference_unique").on(t.reference),
    index("bookings_student_idx").on(t.studentId),
    index("bookings_landlord_idx").on(t.landlordId),
    index("bookings_property_idx").on(t.propertyId),
    index("bookings_status_idx").on(t.status),
    // One active booking per student per property.
    uniqueIndex("bookings_one_active_per_student")
      .on(t.propertyId, t.studentId)
      .where(sql`${t.status} in ('pending','accepted','awaiting_payment','confirmed')`),
    check("bookings_duration_positive", sql`${t.durationMonths} between 1 and 24`),
  ],
);

/* ------------------------------------------------------------------ */
/* Payments (kept separate from bookings & listings)                   */
/* ------------------------------------------------------------------ */

export const platformCharges = pgTable(
  "platform_charges",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: varchar("code", { length: 50 }).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    description: text("description"),
    purpose: paymentPurpose("purpose").notNull(),
    amount: numeric("amount", { precision: 12, scale: 2, mode: "number" }).notNull(),
    durationDays: integer("duration_days"),
    isActive: boolean("is_active").notNull().default(false),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("platform_charges_code_unique").on(t.code),
    check("platform_charges_amount_nonneg", sql`${t.amount} >= 0`),
  ],
);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reference: varchar("reference", { length: 40 }).notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    purpose: paymentPurpose("purpose").notNull(),
    chargeId: uuid("charge_id").references(() => platformCharges.id, { onDelete: "set null" }),
    bookingId: uuid("booking_id").references(() => bookings.id, { onDelete: "set null" }),
    propertyId: uuid("property_id").references(() => properties.id, { onDelete: "set null" }),
    description: varchar("description", { length: 200 }).notNull(),
    amount: numeric("amount", { precision: 12, scale: 2, mode: "number" }).notNull(),
    currency: varchar("currency", { length: 3 }).notNull().default("ZMW"),
    status: paymentStatus("status").notNull().default("pending"),
    provider: varchar("provider", { length: 30 }).notNull(),
    environment: varchar("environment", { length: 10 }).notNull(),
    method: paymentMethod("method"),
    payerPhone: varchar("payer_phone", { length: 20 }),
    providerTransactionId: varchar("provider_transaction_id", { length: 120 }),
    checkoutUrl: text("checkout_url"),
    failureReason: text("failure_reason"),
    serviceActivatedAt: timestamp("service_activated_at", { withTimezone: true }),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("payments_reference_unique").on(t.reference),
    uniqueIndex("payments_provider_txn_unique")
      .on(t.provider, t.providerTransactionId)
      .where(sql`${t.providerTransactionId} is not null`),
    index("payments_user_idx").on(t.userId),
    index("payments_booking_idx").on(t.bookingId),
    index("payments_property_idx").on(t.propertyId),
    index("payments_status_idx").on(t.status),
    index("payments_created_idx").on(t.createdAt),
    check("payments_amount_positive", sql`${t.amount} > 0`),
  ],
);

/** Append-only transaction log for every payment state change & provider call. */
export const paymentEvents = pgTable(
  "payment_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    paymentId: uuid("payment_id")
      .notNull()
      .references(() => payments.id, { onDelete: "cascade" }),
    type: varchar("type", { length: 40 }).notNull(),
    fromStatus: paymentStatus("from_status"),
    toStatus: paymentStatus("to_status"),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    data: jsonb("data").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("payment_events_payment_idx").on(t.paymentId, t.createdAt)],
);

/** Raw inbound webhooks, de-duplicated by event_key for idempotent processing. */
export const paymentWebhookEvents = pgTable(
  "payment_webhook_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    provider: varchar("provider", { length: 30 }).notNull(),
    eventKey: varchar("event_key", { length: 128 }).notNull(),
    paymentReference: varchar("payment_reference", { length: 60 }),
    payload: jsonb("payload").$type<unknown>().notNull(),
    signatureValid: boolean("signature_valid"),
    processed: boolean("processed").notNull().default(false),
    processedAt: timestamp("processed_at", { withTimezone: true }),
    error: text("error"),
    receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("payment_webhook_events_key_unique").on(t.provider, t.eventKey),
    index("payment_webhook_events_ref_idx").on(t.paymentReference),
  ],
);

/* ------------------------------------------------------------------ */
/* Engagement, trust & safety                                          */
/* ------------------------------------------------------------------ */

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: varchar("type", { length: 40 }).notNull(),
    title: varchar("title", { length: 150 }).notNull(),
    body: text("body").notNull(),
    link: text("link"),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("notifications_user_idx").on(t.userId, t.createdAt)],
);

export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    rating: integer("rating").notNull(),
    comment: text("comment").notNull(),
    status: reviewStatus("status").notNull().default("published"),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("reviews_one_per_student").on(t.propertyId, t.studentId),
    check("reviews_rating_range", sql`${t.rating} between 1 and 5`),
  ],
);

export const reports = pgTable(
  "reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    reporterId: uuid("reporter_id").references(() => users.id, { onDelete: "set null" }),
    reason: varchar("reason", { length: 60 }).notNull(),
    details: text("details").notNull(),
    status: reportStatus("status").notNull().default("open"),
    resolvedById: uuid("resolved_by_id").references(() => users.id, { onDelete: "set null" }),
    resolutionNotes: text("resolution_notes"),
    ...timestamps,
  },
  (t) => [index("reports_status_idx").on(t.status), index("reports_property_idx").on(t.propertyId)],
);

export const platformSettings = pgTable("platform_settings", {
  key: varchar("key", { length: 80 }).primaryKey(),
  value: jsonb("value").$type<unknown>().notNull(),
  updatedById: uuid("updated_by_id").references(() => users.id, { onDelete: "set null" }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    action: varchar("action", { length: 80 }).notNull(),
    entityType: varchar("entity_type", { length: 40 }).notNull(),
    entityId: varchar("entity_id", { length: 60 }),
    details: jsonb("details").$type<Record<string, unknown>>().notNull().default({}),
    ipAddress: varchar("ip_address", { length: 64 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("audit_logs_actor_idx").on(t.actorId),
    index("audit_logs_entity_idx").on(t.entityType, t.entityId),
    index("audit_logs_created_idx").on(t.createdAt),
  ],
);

/** Fixed-window rate limiter backed by Postgres (works across serverless instances). */
export const rateLimits = pgTable("rate_limits", {
  key: varchar("key", { length: 200 }).primaryKey(),
  count: integer("count").notNull().default(0),
  resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
});

export type User = typeof users.$inferSelect;
export type Property = typeof properties.$inferSelect;
export type Institution = typeof institutions.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
export type Payment = typeof payments.$inferSelect;
export type PlatformCharge = typeof platformCharges.$inferSelect;
