/**
 * DEMO DATA for local development and stakeholder demos ONLY.
 * Creates sample landlords, students and listings (all clearly marked "Sample listing").
 * Refuses to run against production unless --force is passed.
 *
 * Demo logins (password: Demo12345):
 *   student@demo.bedspacezm.com   landlord@demo.bedspacezm.com   landlord2@demo.bedspacezm.com
 */
import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import { db, pool, schema } from "./_db";

if ((process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production") && !process.argv.includes("--force")) {
  console.error("Refusing to seed demo data in production. Pass --force if you really mean it.");
  process.exit(1);
}

const PASSWORD = "Demo12345";

type Cat = (typeof schema.properties.$inferInsert)["category"];
const listings: {
  title: string; category: Cat; town: string; province: string; area: string; inst: string | null; km: number | null;
  price: number; rooms: number; avail: number; occ: "single" | "shared" | "both"; gender: "any" | "male" | "female";
  furnished: boolean; wifi: boolean; bath: "private" | "shared"; landlord: 0 | 1 | 2; featured?: boolean; amenities: string[];
}[] = [
  { title: "Modern self-contained rooms near UNZA Great East Road campus", category: "self_contained", town: "Lusaka", province: "Lusaka", area: "Chudleigh", inst: "unza", km: 1.2, price: 2800, rooms: 6, avail: 3, occ: "single", gender: "any", furnished: true, wifi: true, bath: "private", landlord: 0, featured: true, amenities: ["wifi", "security-guard", "solar-backup", "borehole", "desk-chair"] },
  { title: "Affordable shared rooms in Kalingalinga for UNZA students", category: "shared_room", town: "Lusaka", province: "Lusaka", area: "Kalingalinga", inst: "unza", km: 0.8, price: 950, rooms: 10, avail: 4, occ: "shared", gender: "male", furnished: true, wifi: false, bath: "shared", landlord: 1, amenities: ["kitchen", "borehole", "near-bus-stop", "bed-mattress"] },
  { title: "Ladies-only student hostel with study room – Mass Media", category: "hostel", town: "Lusaka", province: "Lusaka", area: "Mass Media", inst: "evelyn-hone-college", km: 2.5, price: 1600, rooms: 24, avail: 9, occ: "both", gender: "female", furnished: true, wifi: true, bath: "shared", landlord: 0, featured: true, amenities: ["wifi", "study-area", "cctv", "perimeter-wall", "laundry", "kitchen"] },
  { title: "Spacious bedsitter close to Cavendish University, Longacres", category: "bedsitter", town: "Lusaka", province: "Lusaka", area: "Longacres", inst: "cavendish-university-zambia", km: 1.5, price: 2200, rooms: 2, avail: 1, occ: "single", gender: "any", furnished: false, wifi: false, bath: "private", landlord: 1, amenities: ["parking", "perimeter-wall", "water-tank"] },
  { title: "Student boarding house with meals – Chalala near LAMU", category: "boarding_house", town: "Lusaka", province: "Lusaka", area: "Chalala", inst: "lamu", km: 3.0, price: 1900, rooms: 12, avail: 5, occ: "shared", gender: "any", furnished: true, wifi: true, bath: "shared", landlord: 2, amenities: ["meals", "wifi", "cleaning", "security-guard"] },
  { title: "Shared 3-bedroom apartment for students in Rhodes Park", category: "shared_apartment", town: "Lusaka", province: "Lusaka", area: "Rhodes Park", inst: "evelyn-hone-college", km: 1.0, price: 2500, rooms: 3, avail: 2, occ: "shared", gender: "any", furnished: true, wifi: true, bath: "shared", landlord: 0, amenities: ["wifi", "kitchen", "dstv", "parking"] },
  { title: "CBU student hostel in Riverside with backup power", category: "hostel", town: "Kitwe", province: "Copperbelt", area: "Riverside", inst: "cbu", km: 1.1, price: 1400, rooms: 30, avail: 12, occ: "both", gender: "any", furnished: true, wifi: true, bath: "shared", landlord: 2, featured: true, amenities: ["wifi", "solar-backup", "study-area", "security-guard", "borehole"] },
  { title: "Single rooms in Jambo Drive – walking distance to CBU", category: "single_room", town: "Kitwe", province: "Copperbelt", area: "Jambo Drive", inst: "cbu", km: 0.6, price: 1100, rooms: 8, avail: 0, occ: "single", gender: "male", furnished: false, wifi: false, bath: "shared", landlord: 2, amenities: ["borehole", "kitchen"] },
  { title: "Self-contained student rooms in Parklands, Kitwe", category: "self_contained", town: "Kitwe", province: "Copperbelt", area: "Parklands", inst: "cbu", km: 2.8, price: 2000, rooms: 5, avail: 2, occ: "single", gender: "any", furnished: true, wifi: true, bath: "private", landlord: 0, amenities: ["wifi", "wardrobe", "desk-chair", "cctv"] },
  { title: "Student house to share near Mulungushi University", category: "student_house", town: "Kabwe", province: "Central", area: "Great North Road", inst: "mulungushi-university", km: 3.5, price: 850, rooms: 4, avail: 3, occ: "shared", gender: "any", furnished: false, wifi: false, bath: "shared", landlord: 1, amenities: ["kitchen", "borehole", "parking"] },
  { title: "Quiet single rooms for Northrise students – Kansenshi", category: "single_room", town: "Ndola", province: "Copperbelt", area: "Kansenshi", inst: "northrise-university", km: 4.0, price: 1300, rooms: 6, avail: 2, occ: "single", gender: "female", furnished: true, wifi: true, bath: "shared", landlord: 0, amenities: ["wifi", "security-guard", "laundry"] },
  { title: "Budget bedsitters in Northmead near city colleges", category: "bedsitter", town: "Lusaka", province: "Lusaka", area: "Northmead", inst: "zibsip", km: 2.0, price: 1800, rooms: 4, avail: 2, occ: "single", gender: "any", furnished: false, wifi: true, bath: "private", landlord: 1, amenities: ["wifi", "water-tank", "near-bus-stop"] },
];

const descriptions = [
  "Sample listing for demonstration purposes. Clean, secure and well-maintained student accommodation with reliable water and electricity. Rooms are bright and airy with good ventilation. The landlord lives nearby and responds quickly to maintenance requests.",
  "Sample listing for demonstration purposes. Comfortable rooms in a quiet, student-friendly neighbourhood. Easy access to public transport, shops and the campus gate. Rent is paid monthly and includes water. Visits can be arranged on weekdays and Saturdays.",
  "Sample listing for demonstration purposes. Ideal for students who want a calm study environment. The property has a secure perimeter wall, a guard at night and a shared kitchen. Tokens for electricity are shared fairly between tenants.",
];

async function upsertUser(email: string, name: string, role: "student" | "landlord", phone: string) {
  const hash = await bcrypt.hash(PASSWORD, 10);
  const [existing] = await db.select().from(schema.users).where(sql`lower(${schema.users.email}) = ${email}`);
  if (existing) return existing.id;
  const [u] = await db.insert(schema.users).values({ email, name, role, phone, passwordHash: hash }).returning({ id: schema.users.id });
  return u!.id;
}

async function main() {
  const inst = await db.select().from(schema.institutions);
  if (!inst.length) throw new Error("Run `npm run db:seed` first.");
  const am = await db.select().from(schema.amenities);
  const instBySlug = new Map(inst.map((i) => [i.slug, i]));
  const amBySlug = new Map(am.map((a) => [a.slug, a.id]));

  const landlordIds = [
    await upsertUser("landlord@demo.bedspacezm.com", "Mwila Properties (Demo)", "landlord", "260971000001"),
    await upsertUser("landlord2@demo.bedspacezm.com", "Chanda Banda (Demo)", "landlord", "260961000002"),
    await upsertUser("landlord3@demo.bedspacezm.com", "Copperbelt Student Homes (Demo)", "landlord", "260951000003"),
  ];
  const studentId = await upsertUser("student@demo.bedspacezm.com", "Natasha Phiri (Demo)", "student", "260977000004");

  await db.insert(schema.landlordProfiles).values([
    { userId: landlordIds[0]!, businessName: "Mwila Properties", town: "Lusaka", province: "Lusaka", verificationStatus: "verified", verifiedAt: new Date(), whatsapp: "260971000001", bio: "Demo landlord managing student rooms in Lusaka." },
    { userId: landlordIds[1]!, town: "Lusaka", province: "Lusaka", verificationStatus: "unverified" },
    { userId: landlordIds[2]!, businessName: "Copperbelt Student Homes", town: "Kitwe", province: "Copperbelt", verificationStatus: "verified", verifiedAt: new Date(), whatsapp: "260951000003" },
  ]).onConflictDoNothing();
  await db.insert(schema.studentProfiles).values({ userId: studentId, institutionId: instBySlug.get("unza")?.id ?? null, programme: "BSc Computer Science", yearOfStudy: 2 }).onConflictDoNothing();

  let n = 0;
  for (const [idx, l] of listings.entries()) {
    const slug = `${l.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-demo${idx}`;
    const [exists] = await db.select({ id: schema.properties.id }).from(schema.properties).where(eq(schema.properties.slug, slug));
    if (exists) continue;
    const i = l.inst ? instBySlug.get(l.inst) : null;
    const [p] = await db
      .insert(schema.properties)
      .values({
        landlordId: landlordIds[l.landlord]!,
        title: l.title,
        slug,
        description: descriptions[idx % descriptions.length]!,
        category: l.category,
        occupancyType: l.occ,
        genderPolicy: l.gender,
        province: l.province,
        town: l.town,
        area: l.area,
        institutionId: i?.id ?? null,
        distanceKm: l.km,
        priceMonthly: l.price,
        depositAmount: l.price,
        totalRooms: l.rooms,
        availableRooms: l.avail,
        furnished: l.furnished,
        hasElectricity: true,
        hasWater: true,
        hasWifi: l.wifi,
        bathroomType: l.bath,
        status: "published",
        publishedAt: new Date(Date.now() - idx * 3600_000 * 7),
        featuredUntil: l.featured ? new Date(Date.now() + 30 * 86400_000) : null,
        viewCount: 20 + idx * 7,
      })
      .returning({ id: schema.properties.id });
    const imgs = [0, 1, 2].map((k) => ((idx + k) % 8) + 1);
    await db.insert(schema.propertyImages).values(imgs.map((m, k) => ({ propertyId: p!.id, url: `/demo/room-${m}.webp`, storageProvider: "demo", storageKey: `demo/room-${m}.webp`, sortOrder: k })));
    const ams = l.amenities.map((s) => amBySlug.get(s)).filter(Boolean) as string[];
    if (ams.length) await db.insert(schema.propertyAmenities).values(ams.map((a) => ({ propertyId: p!.id, amenityId: a })));
    n++;
  }
  console.log(`✔ Demo data ready: ${n} new listings. Demo password for all demo accounts: ${PASSWORD}`);
  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
