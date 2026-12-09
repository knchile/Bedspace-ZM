import type { MetadataRoute } from "next";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { landlordProfiles, properties, users } from "@/db/schema";
import { categoriesWithInventory, institutionsWithInventory, townsWithInventory } from "@/server/queries/properties";
import { CATEGORIES, SITE } from "@/lib/constants";
import { townSlug } from "@/lib/utils";

// Rendered on request (not at build time) so builds never depend on database access.
export const dynamic = "force-dynamic";

/** Only URLs backed by real, live inventory are listed (no thin location pages). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const u = (p: string) => `${SITE.url}${p}`;
  const [props, towns, insts, cats, landlords] = await Promise.all([
    db.select({ slug: properties.slug, updatedAt: properties.updatedAt }).from(properties).innerJoin(users, eq(users.id, properties.landlordId)).where(and(eq(properties.status, "published"), eq(users.status, "active"))),
    townsWithInventory(),
    institutionsWithInventory(),
    categoriesWithInventory(),
    db.select({ id: users.id }).from(users).innerJoin(landlordProfiles, eq(landlordProfiles.userId, users.id)).where(and(eq(users.status, "active"), sql`exists (select 1 from properties p where p.landlord_id = ${users.id} and p.status = 'published')`)),
  ]);
  const staticPages = ["", "/accommodation", "/how-it-works", "/list-your-property", "/pricing", "/faq", "/safety", "/about", "/contact", "/privacy", "/terms"];
  return [
    ...staticPages.map((p) => ({ url: u(p || "/"), changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.5 })),
    ...towns.map((t) => ({ url: u(`/accommodation/in/${townSlug(t.town)}`), changeFrequency: "daily" as const, priority: 0.8 })),
    ...insts.filter((i) => i.count > 0).map((i) => ({ url: u(`/accommodation/near/${i.slug}`), changeFrequency: "daily" as const, priority: 0.9 })),
    ...cats.map((c) => ({ url: u(`/accommodation/type/${CATEGORIES[c.category].slug}`), changeFrequency: "daily" as const, priority: 0.7 })),
    ...props.map((p) => ({ url: u(`/property/${p.slug}`), lastModified: p.updatedAt, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...landlords.map((l) => ({ url: u(`/landlords/${l.id}`), changeFrequency: "weekly" as const, priority: 0.4 })),
  ];
}
