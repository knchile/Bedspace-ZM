export const SITE = {
  name: "BedSpaceZM",
  domain: "BedSpaceZM.com",
  tagline: "Find Your Student Accommodation in Zambia",
  description:
    "Discover affordable, safe and verified student accommodation near universities and colleges across Zambia. Hostels, bedsitters, self-contained rooms and boarding houses.",
  url: (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, ""),
  supportEmail: "support@bedspacezm.com",
};

export const PROVINCES = [
  "Central",
  "Copperbelt",
  "Eastern",
  "Luapula",
  "Lusaka",
  "Muchinga",
  "Northern",
  "North-Western",
  "Southern",
  "Western",
] as const;

export const CATEGORIES = {
  hostel: { label: "Student Hostel", plural: "Student hostels", slug: "student-hostels" },
  single_room: { label: "Single Room", plural: "Single rooms", slug: "single-rooms" },
  shared_room: { label: "Shared Room", plural: "Shared rooms", slug: "shared-rooms" },
  bedsitter: { label: "Bedsitter", plural: "Bedsitters", slug: "bedsitters" },
  self_contained: { label: "Self-Contained Room", plural: "Self-contained rooms", slug: "self-contained-rooms" },
  boarding_house: { label: "Boarding House", plural: "Boarding houses", slug: "boarding-houses" },
  shared_apartment: { label: "Shared Apartment", plural: "Shared apartments", slug: "shared-apartments" },
  student_house: { label: "Student House", plural: "Student houses", slug: "student-houses" },
} as const;
export type CategoryKey = keyof typeof CATEGORIES;
export const CATEGORY_KEYS = Object.keys(CATEGORIES) as CategoryKey[];

export const OCCUPANCY_LABELS = { single: "Single occupancy", shared: "Shared occupancy", both: "Single & shared" } as const;
export const GENDER_LABELS = { any: "Mixed / any", male: "Male only", female: "Female only" } as const;
export const BATHROOM_LABELS = { private: "Private / en-suite bathroom", shared: "Shared bathroom" } as const;

export const BOOKING_STATUS_LABELS = {
  pending: "Pending",
  accepted: "Accepted",
  rejected: "Rejected",
  awaiting_payment: "Awaiting payment",
  confirmed: "Confirmed",
  cancelled: "Cancelled",
} as const;

export const PAYMENT_STATUS_LABELS = {
  pending: "Pending",
  processing: "Processing",
  successful: "Successful",
  failed: "Failed",
  cancelled: "Cancelled",
  expired: "Expired",
} as const;

export const PAYMENT_PURPOSE_LABELS = {
  listing_fee: "Listing fee",
  featured_listing: "Featured listing",
  booking_fee: "Booking / reservation fee",
  other: "Platform charge",
} as const;

export const VERIFICATION_LABELS = {
  unverified: "Unverified",
  pending: "Pending review",
  verified: "Verified",
  rejected: "Rejected",
} as const;

export const PROPERTY_STATUS_LABELS = {
  draft: "Draft",
  pending_review: "Pending review",
  published: "Published",
  rejected: "Rejected",
  suspended: "Suspended",
  archived: "Archived",
} as const;

export const DOCUMENT_TYPE_LABELS = {
  nrc: "National Registration Card (NRC)",
  passport: "Passport",
  title_deed: "Title deed / certificate of title",
  lease_agreement: "Lease or rental agreement",
  authority_letter: "Letter of authority from owner",
  utility_bill: "Utility bill (ZESCO / water)",
  other: "Other supporting document",
} as const;

export const REPORT_REASONS = {
  scam: "Suspected scam or fraud",
  wrong_info: "Incorrect or misleading information",
  unavailable: "Property not available",
  unsafe: "Safety concern",
  duplicate: "Duplicate listing",
  other: "Other",
} as const;

export const CHARGE_CODES = {
  listing: "listing_fee",
  featured: "featured_listing",
  booking: "booking_fee",
} as const;
