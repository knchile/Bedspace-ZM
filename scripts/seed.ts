/**
 * Production-safe reference data: institutions, amenities, platform charges and settings.
 * Idempotent — safe to run multiple times.
 */
import { sql } from "drizzle-orm";
import { db, pool, schema } from "./_db";

const institutions = [
  { name: "University of Zambia", shortName: "UNZA", slug: "unza", type: "university", province: "Lusaka", town: "Lusaka", latitude: -15.3919, longitude: 28.3285, website: "https://www.unza.zm" },
  { name: "Copperbelt University", shortName: "CBU", slug: "cbu", type: "university", province: "Copperbelt", town: "Kitwe", latitude: -12.8016, longitude: 28.2366, website: "https://www.cbu.ac.zm" },
  { name: "Mulungushi University", shortName: "MU", slug: "mulungushi-university", type: "university", province: "Central", town: "Kabwe", latitude: -14.2946, longitude: 28.5592, website: "https://www.mu.ac.zm" },
  { name: "Lusaka Apex Medical University", shortName: "LAMU", slug: "lamu", type: "university", province: "Lusaka", town: "Lusaka", latitude: -15.4017, longitude: 28.3467, website: null },
  { name: "Cavendish University Zambia", shortName: "CUZ", slug: "cavendish-university-zambia", type: "university", province: "Lusaka", town: "Lusaka", latitude: -15.4257, longitude: 28.2867, website: "https://www.cavendish.co.zm" },
  { name: "Evelyn Hone College", shortName: "EHC", slug: "evelyn-hone-college", type: "college", province: "Lusaka", town: "Lusaka", latitude: -15.4206, longitude: 28.2953, website: null },
  { name: "Northrise University", shortName: "NU", slug: "northrise-university", type: "university", province: "Copperbelt", town: "Ndola", latitude: -12.9363, longitude: 28.6588, website: null },
  { name: "Zambia Institute of Business Studies and Industrial Practice", shortName: "ZIBSIP", slug: "zibsip", type: "college", province: "Lusaka", town: "Lusaka", latitude: null, longitude: null, website: null },
] as const;

const amenities = [
  ["wifi", "Wi-Fi internet", "wifi"],
  ["security-guard", "Security guard", "shield"],
  ["perimeter-wall", "Perimeter wall / fence", "fence"],
  ["cctv", "CCTV", "cctv"],
  ["solar-backup", "Solar / backup power", "sun"],
  ["borehole", "Borehole water", "droplets"],
  ["water-tank", "Water tank storage", "container"],
  ["kitchen", "Shared kitchen", "cooking-pot"],
  ["study-area", "Study area", "book-open"],
  ["laundry", "Laundry area", "washing-machine"],
  ["parking", "Parking", "car"],
  ["dstv", "TV / DSTV", "tv"],
  ["bed-mattress", "Bed & mattress", "bed"],
  ["wardrobe", "Wardrobe", "shirt"],
  ["desk-chair", "Study desk & chair", "lamp-desk"],
  ["meals", "Meals provided", "utensils"],
  ["cleaning", "Cleaning service", "sparkles"],
  ["near-bus-stop", "Near bus stop", "bus"],
] as const;

const charges = [
  { code: "listing_fee", name: "Listing fee", purpose: "listing_fee", amount: 100, durationDays: null, description: "One-off fee to publish a property listing." },
  { code: "featured_listing", name: "Featured listing (30 days)", purpose: "featured_listing", amount: 150, durationDays: 30, description: "Show a listing at the top of search results and on the homepage." },
  { code: "booking_fee", name: "Booking / reservation fee", purpose: "booking_fee", amount: 50, durationDays: null, description: "Platform fee a student pays to confirm an accepted booking. Not rent and not a deposit." },
] as const;

async function main() {
  for (const i of institutions) {
    await db.insert(schema.institutions).values({ ...i, latitude: i.latitude ?? null, longitude: i.longitude ?? null }).onConflictDoNothing({ target: schema.institutions.slug });
  }
  for (const [slug, name, icon] of amenities) {
    await db.insert(schema.amenities).values({ slug, name, icon }).onConflictDoNothing({ target: schema.amenities.slug });
  }
  // Charges are created INACTIVE: payments must be configured & verified before an admin enables them.
  for (const c of charges) {
    await db.insert(schema.platformCharges).values({ ...c, isActive: false }).onConflictDoNothing({ target: schema.platformCharges.code });
  }
  await db.execute(sql`
    insert into platform_settings (key, value) values ('general', ${JSON.stringify({
      contactEmail: "support@bedspacezm.com",
      contactPhone: "260970000000",
      whatsappNumber: "260970000000",
      paymentWindowHours: 48,
      requireListingReview: true,
    })}::jsonb) on conflict (key) do nothing
  `);
  console.log("✔ Reference data seeded");
  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
