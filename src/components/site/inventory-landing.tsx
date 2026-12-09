import Link from "next/link";
import { ChevronRight, Search } from "lucide-react";
import { PropertyGrid } from "@/components/property/property-card";
import { Pagination } from "@/components/common/pagination";
import { Button } from "@/components/ui/button";
import type { PropertyCardData } from "@/server/queries/properties";
import { SITE } from "@/lib/constants";
import { formatKwacha } from "@/lib/utils";

/** Shared layout for SEO landing pages (town / institution / category). Only rendered when inventory exists. */
export function InventoryLanding({
  crumbs, title, intro, total, minPrice, items, favourites, page, pages, baseHref, searchHref, related,
}: {
  crumbs: { href: string; label: string }[];
  title: string; intro: string; total: number; minPrice: number | null;
  items: PropertyCardData[]; favourites: Set<string>; page: number; pages: number; baseHref: string; searchHref: string;
  related?: { heading: string; links: { href: string; label: string; count?: number }[] }[];
}) {
  const ld = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.label, item: `${SITE.url}${c.href}` })),
  };
  return (
    <div className="bg-surface/60">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <section className="border-b bg-white">
        <div className="container-page py-8 sm:py-12">
          <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
            {crumbs.map((c, i) => (
              <span key={c.href} className="flex items-center gap-1">
                {i > 0 && <ChevronRight className="size-3" />}
                {i < crumbs.length - 1 ? <Link href={c.href} className="hover:text-foreground">{c.label}</Link> : <span className="text-foreground">{c.label}</span>}
              </span>
            ))}
          </nav>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
          <p className="mt-3 max-w-3xl text-muted-foreground">{intro}</p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-brand-green-50 px-3 py-1 text-sm font-semibold text-brand-green">{total} {total === 1 ? "listing" : "listings"}</span>
            {minPrice !== null && <span className="rounded-full bg-brand-blue-50 px-3 py-1 text-sm font-semibold text-brand-blue">From {formatKwacha(minPrice)}/month</span>}
            <Button asChild variant="outline" size="sm"><Link href={searchHref}><Search /> Filter these results</Link></Button>
          </div>
        </div>
      </section>
      <div className="container-page py-8">
        <PropertyGrid items={items} favourites={favourites} />
        <Pagination page={page} pages={pages} makeHref={(p) => (p === 1 ? baseHref : `${baseHref}?page=${p}`)} />
        {related?.filter((r) => r.links.length).map((r) => (
          <section key={r.heading} className="mt-10">
            <h2 className="text-lg font-bold">{r.heading}</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {r.links.map((l) => (
                <Link key={l.href} href={l.href} className="rounded-full border bg-white px-3 py-1.5 text-sm font-medium hover:border-brand-green hover:text-brand-green">
                  {l.label}{l.count !== undefined && <span className="ml-1 text-muted-foreground">({l.count})</span>}
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
