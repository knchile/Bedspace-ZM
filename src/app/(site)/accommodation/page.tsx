import type { Metadata } from "next";
import Link from "next/link";
import { Building2, GraduationCap, MapPin } from "lucide-react";
import { categoriesWithInventory, institutionsWithInventory, townsWithInventory } from "@/server/queries/properties";
import { CATEGORIES } from "@/lib/constants";
import { formatKwacha, townSlug } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Student accommodation by town, university and type",
  description: "Browse student accommodation across Zambia by town, near your university or college, or by room type.",
  alternates: { canonical: "/accommodation" },
};

export default async function AccommodationIndex() {
  const [towns, insts, cats] = await Promise.all([townsWithInventory(), institutionsWithInventory(), categoriesWithInventory()]);
  const instLive = insts.filter((i) => i.count > 0);
  const card = "flex items-center justify-between gap-3 rounded-2xl border bg-white p-4 shadow-card transition hover:border-brand-green";
  return (
    <div className="container-page py-8 sm:py-12">
      <h1 className="text-2xl font-extrabold sm:text-4xl">Browse student accommodation</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">Only locations with live listings are shown. New towns and campuses appear automatically as landlords list.</p>
      {[
        { title: "Near your institution", icon: GraduationCap, items: instLive.map((i) => ({ href: `/accommodation/near/${i.slug}`, label: i.shortName ? `${i.shortName} — ${i.name}` : i.name, sub: i.town, count: i.count, min: i.minPrice })) },
        { title: "By town", icon: MapPin, items: towns.map((t) => ({ href: `/accommodation/in/${townSlug(t.town)}`, label: t.town, sub: `${t.province} Province`, count: t.count, min: t.minPrice })) },
        { title: "By type", icon: Building2, items: cats.map((c) => ({ href: `/accommodation/type/${CATEGORIES[c.category].slug}`, label: CATEGORIES[c.category].plural, sub: "Across Zambia", count: c.count, min: null as number | null })) },
      ].map((g) => (
        <section key={g.title} className="mt-10">
          <h2 className="flex items-center gap-2 text-lg font-bold"><g.icon className="size-5 text-brand-green" /> {g.title}</h2>
          {g.items.length ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {g.items.map((i) => (
                <Link key={i.href} href={i.href} className={card}>
                  <span className="min-w-0"><span className="block truncate font-semibold">{i.label}</span><span className="text-xs text-muted-foreground">{i.sub}{i.min ? ` · from ${formatKwacha(i.min)}` : ""}</span></span>
                  <span className="shrink-0 rounded-full bg-brand-green-50 px-2.5 py-0.5 text-xs font-bold text-brand-green">{i.count}</span>
                </Link>
              ))}
            </div>
          ) : <p className="mt-3 text-sm text-muted-foreground">No listings yet.</p>}
        </section>
      ))}
    </div>
  );
}
