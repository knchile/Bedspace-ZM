import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SearchX, X } from "lucide-react";
import { PropertyGrid } from "@/components/property/property-card";
import { SearchFilters } from "@/components/search/search-filters";
import { SortSelect } from "@/components/search/sort-select";
import { Pagination } from "@/components/common/pagination";
import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";
import { activeInstitutions, searchParamsSchema, searchProperties, townsWithInventory } from "@/server/queries/properties";
import { getFavouriteIds } from "@/server/queries/user";
import { getCurrentUser } from "@/server/session";
import { CATEGORIES } from "@/lib/constants";

type SP = Promise<Record<string, string | string[] | undefined>>;

function flat(sp: Record<string, string | string[] | undefined>) {
  return Object.fromEntries(Object.entries(sp).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]).filter(([, v]) => v !== undefined && v !== "")) as Record<string, string>;
}

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const f = searchParamsSchema.parse(flat(await searchParams));
  const parts = [f.category ? CATEGORIES[f.category].plural : "Student accommodation", f.town ? `in ${f.town}` : "in Zambia"];
  return { title: parts.join(" "), description: `Search ${parts.join(" ").toLowerCase()} on BedSpaceZM. Filter by price, institution, Wi‑Fi, water and more.`, robots: { index: false, follow: true } };
}

export default async function SearchPage({ searchParams }: { searchParams: SP }) {
  const raw = flat(await searchParams);
  const filters = searchParamsSchema.parse(raw);
  const [result, towns, insts, user] = await Promise.all([searchProperties(filters), townsWithInventory(), activeInstitutions(), getCurrentUser()]);
  const favs = user?.role === "student" ? await getFavouriteIds(user.id) : new Set<string>();
  const instName = filters.institution ? insts.find((i) => i.slug === filters.institution) : null;

  const chipKeys = Object.keys(raw).filter((k) => !["page", "sort"].includes(k));
  const label = (k: string, v: string) => {
    const map: Record<string, string> = {
      category: CATEGORIES[v as keyof typeof CATEGORIES]?.label ?? v,
      institution: instName?.shortName ?? instName?.name ?? v,
      minPrice: `From K${v}`,
      maxPrice: `Up to K${v}`,
      maxDistance: `Within ${v} km`,
      electricity: "Electricity",
      water: "Water",
      wifi: "Wi‑Fi",
      available: "Available now",
      verified: "Verified landlords",
      furnished: v === "yes" ? "Furnished" : "Unfurnished",
      bathroom: v === "private" ? "Private bathroom" : "Shared bathroom",
      occupancy: v === "single" ? "Single" : "Shared",
      gender: v === "female" ? "Female-friendly" : "Male-friendly",
      q: `“${v}”`,
    };
    return map[k] ?? v;
  };
  const without = (key: string) => {
    const q = new URLSearchParams(raw);
    q.delete(key);
    q.delete("page");
    return `/search${q.size ? `?${q}` : ""}`;
  };
  const pageHref = (p: number) => {
    const q = new URLSearchParams(raw);
    q.set("page", String(p));
    return `/search?${q}`;
  };

  const heading = `${filters.category ? CATEGORIES[filters.category].plural : "Student accommodation"}${instName ? ` near ${instName.shortName ?? instName.name}` : ""}${filters.town ? ` in ${filters.town}` : ""}`;

  return (
    <div className="bg-surface/60">
      <div className="container-page py-6 sm:py-10">
        <div className="mb-6">
          <h1 className="text-2xl font-bold sm:text-3xl">{heading}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{result.total} {result.total === 1 ? "property" : "properties"} found</p>
        </div>
        <div className="grid gap-6 lg:grid-cols-[290px_1fr]">
          <SearchFilters values={raw} towns={Array.from(new Set([...towns.map((t) => t.town), ...insts.map((i) => i.town)])).sort()} institutions={insts} activeCount={chipKeys.length} />
          <div className="min-w-0">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {chipKeys.map((k) => (
                  <Link key={k} href={without(k)} className="inline-flex items-center gap-1 rounded-full border bg-white px-3 py-1.5 text-xs font-medium hover:border-destructive hover:text-destructive">
                    {label(k, raw[k]!)} <X className="size-3.5" />
                  </Link>
                ))}
                {chipKeys.length > 1 && <Link href="/search" className="px-2 py-1.5 text-xs font-semibold text-brand-blue">Clear all</Link>}
              </div>
              <Suspense><SortSelect value={filters.sort ?? "newest"} /></Suspense>
            </div>
            {result.rows.length ? (
              <>
                <PropertyGrid items={result.rows} favourites={favs} className="xl:grid-cols-3" />
                <Pagination page={result.page} pages={result.pages} makeHref={pageHref} />
              </>
            ) : (
              <EmptyState icon={SearchX} title="No properties match your filters" description="Try widening your price range, removing some filters or searching a nearby town." action={<Button asChild variant="outline"><Link href="/search">Clear filters</Link></Button>} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
