import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InventoryLanding } from "@/components/site/inventory-landing";
import { categoriesWithInventory, searchProperties, townsWithInventory } from "@/server/queries/properties";
import { getFavouriteIds } from "@/server/queries/user";
import { getCurrentUser } from "@/server/session";
import { CATEGORIES, CATEGORY_KEYS } from "@/lib/constants";
import { townSlug } from "@/lib/utils";

type P = { params: Promise<{ category: string }>; searchParams: Promise<{ page?: string }> };

async function resolve(slug: string) {
  const key = CATEGORY_KEYS.find((k) => CATEGORIES[k].slug === slug);
  if (!key) return null;
  const cats = await categoriesWithInventory();
  const c = cats.find((x) => x.category === key);
  return c && c.count > 0 ? { key, count: c.count, cats } : null;
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const r = await resolve((await params).category);
  if (!r) return { title: "Not found", robots: { index: false } };
  const c = CATEGORIES[r.key];
  return {
    title: `${c.plural} for students in Zambia`,
    description: `Browse ${r.count} ${c.plural.toLowerCase()} for university and college students across Zambia. Compare prices and amenities.`,
    alternates: { canonical: `/accommodation/type/${c.slug}` },
  };
}

export default async function CategoryPage({ params, searchParams }: P) {
  const r = await resolve((await params).category);
  if (!r) notFound();
  const c = CATEGORIES[r.key];
  const page = Math.max(1, Math.min(500, Number((await searchParams).page) || 1));
  const [result, towns, user] = await Promise.all([searchProperties({ category: r.key, page }), townsWithInventory(), getCurrentUser()]);
  const favs = user?.role === "student" ? await getFavouriteIds(user.id) : new Set<string>();
  return (
    <InventoryLanding
      crumbs={[{ href: "/", label: "Home" }, { href: "/accommodation", label: "Accommodation" }, { href: `/accommodation/type/${c.slug}`, label: c.plural }]}
      title={`${c.plural} for students`}
      intro={`All ${c.plural.toLowerCase()} currently listed on BedSpaceZM. Filter by town, institution, budget and amenities to find the right fit.`}
      total={result.total} minPrice={null} items={result.rows} favourites={favs} page={result.page} pages={result.pages}
      baseHref={`/accommodation/type/${c.slug}`} searchHref={`/search?category=${r.key}`}
      related={[
        { heading: "Other types", links: r.cats.filter((x) => x.category !== r.key).map((x) => ({ href: `/accommodation/type/${CATEGORIES[x.category].slug}`, label: CATEGORIES[x.category].plural, count: x.count })) },
        { heading: "By town", links: towns.slice(0, 12).map((t) => ({ href: `/accommodation/in/${townSlug(t.town)}`, label: t.town, count: t.count })) },
      ]}
    />
  );
}
