import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InventoryLanding } from "@/components/site/inventory-landing";
import { institutionsWithInventory, searchProperties } from "@/server/queries/properties";
import { getFavouriteIds } from "@/server/queries/user";
import { getCurrentUser } from "@/server/session";

type P = { params: Promise<{ institution: string }>; searchParams: Promise<{ page?: string }> };

async function resolve(slug: string) {
  const all = await institutionsWithInventory();
  const inst = all.find((i) => i.slug === slug && i.count > 0) ?? null;
  return { inst, all };
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { inst } = await resolve((await params).institution);
  if (!inst) return { title: "Not found", robots: { index: false } };
  const short = inst.shortName ?? inst.name;
  const title = `Student accommodation near ${short}`;
  return {
    title,
    description: `${inst.count} student rooms and hostels near ${inst.name} in ${inst.town}${inst.minPrice ? `, from K${inst.minPrice}/month` : ""}. Book with verified landlords on BedSpaceZM.`,
    alternates: { canonical: `/accommodation/near/${inst.slug}` },
    openGraph: { title },
  };
}

export default async function InstitutionPage({ params, searchParams }: P) {
  const { inst, all } = await resolve((await params).institution);
  if (!inst) notFound(); // only institutions with live inventory get a page
  const page = Math.max(1, Math.min(500, Number((await searchParams).page) || 1));
  const [result, user] = await Promise.all([searchProperties({ institution: inst.slug, sort: "distance", page }), getCurrentUser()]);
  const favs = user?.role === "student" ? await getFavouriteIds(user.id) : new Set<string>();
  const short = inst.shortName ?? inst.name;
  return (
    <InventoryLanding
      crumbs={[{ href: "/", label: "Home" }, { href: "/accommodation", label: "Accommodation" }, { href: `/accommodation/near/${inst.slug}`, label: short }]}
      title={`Student accommodation near ${short}`}
      intro={`Looking for a room near ${inst.name}? Browse hostels, single and shared rooms, bedsitters and boarding houses close to campus in ${inst.town}, sorted by distance. Message landlords on WhatsApp or request a booking online.`}
      total={result.total} minPrice={inst.minPrice} items={result.rows} favourites={favs} page={result.page} pages={result.pages}
      baseHref={`/accommodation/near/${inst.slug}`} searchHref={`/search?institution=${inst.slug}&sort=distance`}
      related={[{ heading: "Other institutions", links: all.filter((i) => i.id !== inst.id && i.count > 0).map((i) => ({ href: `/accommodation/near/${i.slug}`, label: i.shortName ?? i.name, count: i.count })) }]}
    />
  );
}
