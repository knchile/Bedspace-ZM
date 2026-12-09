import "server-only";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { favourites, institutions, landlordProfiles, properties, users } from "@/db/schema";
import type { PropertyCardData } from "./properties";

export async function getFavouriteIds(userId: string) {
  const rows = await db.select({ id: favourites.propertyId }).from(favourites).where(eq(favourites.userId, userId));
  return new Set(rows.map((r) => r.id));
}

export async function favouriteProperties(userId: string): Promise<PropertyCardData[]> {
  const rows = await db
    .select({
      id: properties.id, slug: properties.slug, title: properties.title, category: properties.category, occupancyType: properties.occupancyType,
      genderPolicy: properties.genderPolicy, town: properties.town, area: properties.area, province: properties.province, priceMonthly: properties.priceMonthly,
      availableRooms: properties.availableRooms, totalRooms: properties.totalRooms, furnished: properties.furnished, hasWifi: properties.hasWifi,
      hasWater: properties.hasWater, hasElectricity: properties.hasElectricity, bathroomType: properties.bathroomType, distanceKm: properties.distanceKm,
      featuredUntil: properties.featuredUntil, publishedAt: properties.publishedAt, institutionName: institutions.name, institutionShort: institutions.shortName,
      landlordVerified: sql<boolean>`${landlordProfiles.verificationStatus} = 'verified'`,
      coverUrl: sql<string | null>`(select url from property_images pi where pi.property_id = ${properties.id} order by pi.sort_order, pi.created_at limit 1)`,
      imageCount: sql<number>`(select count(*)::int from property_images pi where pi.property_id = ${properties.id})`,
      rating: sql<number | null>`(select round(avg(rating)::numeric,1)::float from reviews r where r.property_id = ${properties.id} and r.status='published')`,
    })
    .from(favourites)
    .innerJoin(properties, eq(properties.id, favourites.propertyId))
    .innerJoin(users, eq(users.id, properties.landlordId))
    .leftJoin(institutions, eq(institutions.id, properties.institutionId))
    .leftJoin(landlordProfiles, eq(landlordProfiles.userId, properties.landlordId))
    .where(and(eq(favourites.userId, userId), eq(properties.status, "published"), eq(users.status, "active")))
    .orderBy(desc(favourites.createdAt));
  return rows as PropertyCardData[];
}
