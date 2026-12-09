import "server-only";
import { and, asc, desc, eq, gte, ilike, inArray, lte, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import {
  amenities,
  institutions,
  landlordProfiles,
  properties,
  propertyAmenities,
  propertyImages,
  reviews,
  users,
} from "@/db/schema";
import { CATEGORY_KEYS, type CategoryKey } from "@/lib/constants";
import { z } from "zod";

export const searchParamsSchema = z.object({
  q: z.string().trim().max(100).optional().catch(undefined),
  province: z.string().max(40).optional().catch(undefined),
  town: z.string().max(80).optional().catch(undefined),
  institution: z.string().max(120).optional().catch(undefined),
  category: z.enum(CATEGORY_KEYS as [CategoryKey, ...CategoryKey[]]).optional().catch(undefined),
  minPrice: z.coerce.number().int().min(0).max(1_000_000).optional().catch(undefined),
  maxPrice: z.coerce.number().int().min(0).max(1_000_000).optional().catch(undefined),
  occupancy: z.enum(["single", "shared"]).optional().catch(undefined),
  furnished: z.enum(["yes", "no"]).optional().catch(undefined),
  electricity: z.literal("1").optional().catch(undefined),
  water: z.literal("1").optional().catch(undefined),
  wifi: z.literal("1").optional().catch(undefined),
  bathroom: z.enum(["private", "shared"]).optional().catch(undefined),
  available: z.literal("1").optional().catch(undefined),
  verified: z.literal("1").optional().catch(undefined),
  gender: z.enum(["male", "female"]).optional().catch(undefined),
  maxDistance: z.coerce.number().min(0.5).max(50).optional().catch(undefined),
  sort: z.enum(["newest", "price_asc", "price_desc", "distance"]).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(500).optional().catch(undefined),
});
export type SearchFilters = z.infer<typeof searchParamsSchema>;

export const PAGE_SIZE = 12;

/** Base columns for property cards. */
const cardColumns = {
  id: properties.id,
  slug: properties.slug,
  title: properties.title,
  category: properties.category,
  occupancyType: properties.occupancyType,
  genderPolicy: properties.genderPolicy,
  town: properties.town,
  area: properties.area,
  province: properties.province,
  priceMonthly: properties.priceMonthly,
  availableRooms: properties.availableRooms,
  totalRooms: properties.totalRooms,
  furnished: properties.furnished,
  hasWifi: properties.hasWifi,
  hasWater: properties.hasWater,
  hasElectricity: properties.hasElectricity,
  bathroomType: properties.bathroomType,
  distanceKm: properties.distanceKm,
  featuredUntil: properties.featuredUntil,
  publishedAt: properties.publishedAt,
  institutionName: institutions.name,
  institutionShort: institutions.shortName,
  landlordVerified: sql<boolean>`${landlordProfiles.verificationStatus} = 'verified'`,
  coverUrl: sql<string | null>`(select url from property_images pi where pi.property_id = ${properties.id} order by pi.sort_order asc, pi.created_at asc limit 1)`,
  imageCount: sql<number>`(select count(*)::int from property_images pi where pi.property_id = ${properties.id})`,
  rating: sql<number | null>`(select round(avg(rating)::numeric, 1)::float from reviews r where r.property_id = ${properties.id} and r.status = 'published')`,
};
export type PropertyCardData = {
  id: string;
  slug: string;
  title: string;
  category: CategoryKey;
  occupancyType: "single" | "shared" | "both";
  genderPolicy: "any" | "male" | "female";
  town: string;
  area: string;
  province: string;
  priceMonthly: number;
  availableRooms: number;
  totalRooms: number;
  furnished: boolean;
  hasWifi: boolean;
  hasWater: boolean;
  hasElectricity: boolean;
  bathroomType: "private" | "shared";
  distanceKm: number | null;
  featuredUntil: Date | null;
  publishedAt: Date | null;
  institutionName: string | null;
  institutionShort: string | null;
  landlordVerified: boolean;
  coverUrl: string | null;
  imageCount: number;
  rating: number | null;
};

function baseQuery() {
  return db
    .select(cardColumns)
    .from(properties)
    .leftJoin(institutions, eq(institutions.id, properties.institutionId))
    .leftJoin(landlordProfiles, eq(landlordProfiles.userId, properties.landlordId))
    .innerJoin(users, eq(users.id, properties.landlordId));
}

const publicVisible = () => and(eq(properties.status, "published"), eq(users.status, "active"));

export async function searchProperties(filters: SearchFilters) {
  const where: (SQL | undefined)[] = [publicVisible()];
  if (filters.q) {
    const like = `%${filters.q.replace(/[%_]/g, "")}%`;
    where.push(or(ilike(properties.title, like), ilike(properties.area, like), ilike(properties.town, like), ilike(institutions.name, like), ilike(institutions.shortName, like)));
  }
  if (filters.province) where.push(eq(properties.province, filters.province));
  if (filters.town) where.push(sql`lower(${properties.town}) = lower(${filters.town})`);
  if (filters.institution) where.push(eq(institutions.slug, filters.institution));
  if (filters.category) where.push(eq(properties.category, filters.category));
  if (filters.minPrice !== undefined) where.push(gte(properties.priceMonthly, filters.minPrice));
  if (filters.maxPrice !== undefined) where.push(lte(properties.priceMonthly, filters.maxPrice));
  if (filters.occupancy) where.push(inArray(properties.occupancyType, [filters.occupancy, "both"]));
  if (filters.furnished) where.push(eq(properties.furnished, filters.furnished === "yes"));
  if (filters.electricity) where.push(eq(properties.hasElectricity, true));
  if (filters.water) where.push(eq(properties.hasWater, true));
  if (filters.wifi) where.push(eq(properties.hasWifi, true));
  if (filters.bathroom) where.push(eq(properties.bathroomType, filters.bathroom));
  if (filters.available) where.push(sql`${properties.availableRooms} > 0`);
  if (filters.verified) where.push(eq(landlordProfiles.verificationStatus, "verified"));
  if (filters.gender) where.push(inArray(properties.genderPolicy, [filters.gender, "any"]));
  if (filters.maxDistance !== undefined) where.push(lte(properties.distanceKm, filters.maxDistance));

  const order =
    filters.sort === "price_asc"
      ? [asc(properties.priceMonthly)]
      : filters.sort === "price_desc"
        ? [desc(properties.priceMonthly)]
        : filters.sort === "distance"
          ? [sql`${properties.distanceKm} asc nulls last`]
          : [sql`(${properties.featuredUntil} > now()) desc nulls last`, desc(properties.publishedAt)];

  const page = filters.page ?? 1;
  const cond = and(...where);
  const [rows, totals] = await Promise.all([
    baseQuery().where(cond).orderBy(...order).limit(PAGE_SIZE).offset((page - 1) * PAGE_SIZE),
    db
      .select({ total: sql<number>`count(*)::int` })
      .from(properties)
      .leftJoin(institutions, eq(institutions.id, properties.institutionId))
      .leftJoin(landlordProfiles, eq(landlordProfiles.userId, properties.landlordId))
      .innerJoin(users, eq(users.id, properties.landlordId))
      .where(cond),
  ]);
  const total = totals[0]?.total ?? 0;
  return { rows: rows as PropertyCardData[], total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export async function featuredProperties(limit = 8) {
  const rows = await baseQuery()
    .where(and(publicVisible(), sql`${properties.featuredUntil} > now()`))
    .orderBy(sql`random()`)
    .limit(limit);
  return rows as PropertyCardData[];
}

export async function recentProperties(limit = 8) {
  const rows = await baseQuery().where(publicVisible()).orderBy(desc(properties.publishedAt)).limit(limit);
  return rows as PropertyCardData[];
}

export async function propertiesByLandlord(landlordId: string, limit = 24) {
  const rows = await baseQuery()
    .where(and(publicVisible(), eq(properties.landlordId, landlordId)))
    .orderBy(desc(properties.publishedAt))
    .limit(limit);
  return rows as PropertyCardData[];
}

export async function similarProperties(p: { id: string; town: string; institutionId: string | null }, limit = 4) {
  const rows = await baseQuery()
    .where(
      and(
        publicVisible(),
        sql`${properties.id} <> ${p.id}`,
        p.institutionId ? or(eq(properties.institutionId, p.institutionId), eq(properties.town, p.town)) : eq(properties.town, p.town),
      ),
    )
    .orderBy(desc(properties.publishedAt))
    .limit(limit);
  return rows as PropertyCardData[];
}

export async function getPropertyBySlug(slug: string) {
  const [row] = await db
    .select({
      property: properties,
      institution: institutions,
      landlord: { id: users.id, name: users.name, phone: users.phone, status: users.status, createdAt: users.createdAt },
      landlordProfile: landlordProfiles,
    })
    .from(properties)
    .innerJoin(users, eq(users.id, properties.landlordId))
    .leftJoin(landlordProfiles, eq(landlordProfiles.userId, properties.landlordId))
    .leftJoin(institutions, eq(institutions.id, properties.institutionId))
    .where(eq(properties.slug, slug))
    .limit(1);
  if (!row) return null;
  const [images, ams, revs] = await Promise.all([
    db.select().from(propertyImages).where(eq(propertyImages.propertyId, row.property.id)).orderBy(asc(propertyImages.sortOrder), asc(propertyImages.createdAt)),
    db
      .select({ id: amenities.id, name: amenities.name, icon: amenities.icon, slug: amenities.slug })
      .from(propertyAmenities)
      .innerJoin(amenities, eq(amenities.id, propertyAmenities.amenityId))
      .where(eq(propertyAmenities.propertyId, row.property.id))
      .orderBy(asc(amenities.name)),
    db
      .select({ id: reviews.id, rating: reviews.rating, comment: reviews.comment, createdAt: reviews.createdAt, studentName: users.name })
      .from(reviews)
      .innerJoin(users, eq(users.id, reviews.studentId))
      .where(and(eq(reviews.propertyId, row.property.id), eq(reviews.status, "published")))
      .orderBy(desc(reviews.createdAt))
      .limit(20),
  ]);
  return { ...row, images, amenities: ams, reviews: revs };
}

/** Towns with published inventory — drives location pages & sitemap. */
export async function townsWithInventory() {
  return db
    .select({ town: properties.town, province: properties.province, count: sql<number>`count(*)::int`, minPrice: sql<number>`min(${properties.priceMonthly})::int` })
    .from(properties)
    .innerJoin(users, eq(users.id, properties.landlordId))
    .where(publicVisible())
    .groupBy(properties.town, properties.province)
    .orderBy(desc(sql`count(*)`));
}

export async function institutionsWithInventory() {
  return db
    .select({
      id: institutions.id,
      name: institutions.name,
      shortName: institutions.shortName,
      slug: institutions.slug,
      town: institutions.town,
      count: sql<number>`count(${properties.id})::int`,
      minPrice: sql<number | null>`min(${properties.priceMonthly})::int`,
    })
    .from(institutions)
    .leftJoin(
      properties,
      and(eq(properties.institutionId, institutions.id), eq(properties.status, "published")),
    )
    .where(eq(institutions.isActive, true))
    .groupBy(institutions.id)
    .orderBy(desc(sql`count(${properties.id})`), asc(institutions.name));
}

export async function categoriesWithInventory() {
  return db
    .select({ category: properties.category, count: sql<number>`count(*)::int` })
    .from(properties)
    .innerJoin(users, eq(users.id, properties.landlordId))
    .where(publicVisible())
    .groupBy(properties.category);
}

export async function verifiedLandlords(limit = 6) {
  return db
    .select({
      id: users.id,
      name: users.name,
      businessName: landlordProfiles.businessName,
      town: landlordProfiles.town,
      verifiedAt: landlordProfiles.verifiedAt,
      listings: sql<number>`(select count(*)::int from properties p where p.landlord_id = ${users.id} and p.status = 'published')`,
    })
    .from(landlordProfiles)
    .innerJoin(users, eq(users.id, landlordProfiles.userId))
    .where(and(eq(landlordProfiles.verificationStatus, "verified"), eq(users.status, "active")))
    .orderBy(desc(sql`(select count(*) from properties p where p.landlord_id = ${users.id} and p.status = 'published')`))
    .limit(limit);
}

export async function activeInstitutions() {
  return db.select().from(institutions).where(eq(institutions.isActive, true)).orderBy(asc(institutions.name));
}

export async function allAmenities() {
  return db.select().from(amenities).orderBy(asc(amenities.name));
}

export async function platformStats() {
  const [r] = await db.execute<{ listings: number; landlords: number; towns: number; institutions: number }>(sql`
    select
      (select count(*)::int from properties where status = 'published') as listings,
      (select count(*)::int from landlord_profiles where verification_status = 'verified') as landlords,
      (select count(distinct town)::int from properties where status = 'published') as towns,
      (select count(*)::int from institutions where is_active) as institutions
  `).then((r) => r.rows);
  return r!;
}
