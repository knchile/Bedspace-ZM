import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InventoryLanding } from "@/components/site/inventory-landing";
import { institutionsWithInventory, searchProperties, townsWithInventory } from "@/server/queries/properties";
import { getFavouriteIds } from "@/server/queries/user";
import { getCurrentUser } from "@/server/session";
import { townSlug } from "@/lib/utils";

type P = { params: Promise<{ town: string }>; searchParams: Promise<{ page?: string }> };

async function resolveTown(slug: string) {
  const towns = await townsWithInventory();
  return { town: towns.find((t) => townSlug(t.town) === slug) ?? null, towns };
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { town } = await resolveTown((await params).town);
  if (!town) return { title: "Not found", robots: { index: false } };
  const title = `Student accommodation in ${town.town}`;
  return {
    title,
    description: `${town.count} student rooms, hostels and boarding houses in ${town.town}, ${town.province} Province, from K${town.minPrice}/month. Compare prices, amenities and verified landlords.`,
    alternates: { canonical: `/accommodation/in/${townSlug(town.town)}` },
    openGraph: { title },
  };
}

export default async function TownPage({ params, searchParams }: P) {
  const { town, towns } = await resolveTown((await params).town);
  if (!town) notFound(); // only towns with live inventory get a page
  const page = Math.max(1, Math.min(500, Number((await searchParams).page) || 1));
  const [result, insts, user] = await Promise.all([searchProperties({ town: town.town, page }), institutionsWithInventory(), getCurrentUser()]);
  const favs = user?.role === "student" ? await getFavouriteIds(user.id) : new Set<string>();
  const slug = townSlug(town.town);
  return (
    <InventoryLanding
      crumbs={[{ href: "/", label: "Home" }, { href: "/accommodation", label: "Accommodation" }, { href: `/accommodation/in/${slug}`, label: town.town }]}
      title={`Student accommodation in ${town.town}`}
      intro={`Find rooms, hostels, bedsitters and boarding houses for students in ${town.town}, ${town.province} Province. Compare monthly rent, check utilities like water, electricity and Wi‑Fi, and contact landlords directly.`}
      total={result.total} minPrice={town.minPrice} items={result.rows} favourites={favs} page={result.page} pages={result.pages}
      baseHref={`/accommodation/in/${slug}`} searchHref={`/search?town=${encodeURIComponent(town.town)}`}
      related={[
        { heading: `Institutions in ${town.town}`, links: insts.filter((i) => i.town === town.town && i.count > 0).map((i) => ({ href: `/accommodation/near/${i.slug}`, label: i.shortName ?? i.name, count: i.count })) },
        { heading: "Other towns", links: towns.filter((t) => t.town !== town.town).slice(0, 12).map((t) => ({ href: `/accommodation/in/${townSlug(t.town)}`, label: t.town, count: t.count })) },
      ]}
    />
  );
}
