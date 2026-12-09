import Link from "next/link";
import { BadgeCheck, Bath, GraduationCap, Images, MapPin, Star, Users, Wifi, Zap, Droplets, Sofa } from "lucide-react";
import { CATEGORIES } from "@/lib/constants";
import { cn, formatKwacha } from "@/lib/utils";
import type { PropertyCardData } from "@/server/queries/properties";
import { PropertyImage } from "./property-image";
import { FavouriteButton } from "./favourite-button";

export function PropertyCard({ p, favourited, priority, className }: { p: PropertyCardData; favourited?: boolean; priority?: boolean; className?: string }) {
  const featured = p.featuredUntil && new Date(p.featuredUntil) > new Date();
  const available = p.availableRooms > 0;
  return (
    <article className={cn("group relative flex flex-col overflow-hidden rounded-2xl border bg-white shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-card-hover", className)}>
      <div className="relative aspect-[4/3] overflow-hidden bg-surface">
        <PropertyImage src={p.coverUrl} alt={p.title} priority={priority} className="transition-transform duration-500 group-hover:scale-[1.04]" />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <div className="flex flex-wrap gap-1.5">
            {featured && <span className="rounded-full bg-brand-orange px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white shadow">Featured</span>}
            <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-semibold shadow", available ? "bg-white/95 text-brand-green-dark" : "bg-black/70 text-white")}>
              {available ? `${p.availableRooms} room${p.availableRooms > 1 ? "s" : ""} available` : "Fully booked"}
            </span>
          </div>
          <FavouriteButton propertyId={p.id} initial={!!favourited} />
        </div>
        {p.imageCount > 1 && (
          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-medium text-white">
            <Images className="size-3" /> {p.imageCount}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-semibold uppercase tracking-wide text-brand-blue">{CATEGORIES[p.category].label}</span>
          {p.rating ? (
            <span className="inline-flex items-center gap-1 font-semibold"><Star className="size-3.5 fill-brand-orange text-brand-orange" />{p.rating.toFixed(1)}</span>
          ) : null}
        </div>
        <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug">
          <Link href={`/property/${p.slug}`} className="after:absolute after:inset-0 after:content-['']">{p.title}</Link>
        </h3>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="size-3.5 shrink-0 text-brand-orange" />
          <span className="truncate">{p.area}, {p.town}</span>
        </p>
        {p.institutionName && (
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <GraduationCap className="size-3.5 shrink-0 text-brand-green" />
            <span className="truncate">
              {p.distanceKm != null ? `${p.distanceKm} km from ` : "Near "}
              {p.institutionShort ?? p.institutionName}
            </span>
          </p>
        )}
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {p.hasWifi && <span className="inline-flex items-center gap-1"><Wifi className="size-3.5" />Wi‑Fi</span>}
          {p.hasElectricity && <span className="inline-flex items-center gap-1"><Zap className="size-3.5" />Power</span>}
          {p.hasWater && <span className="inline-flex items-center gap-1"><Droplets className="size-3.5" />Water</span>}
          {p.furnished && <span className="inline-flex items-center gap-1"><Sofa className="size-3.5" />Furnished</span>}
          <span className="inline-flex items-center gap-1"><Bath className="size-3.5" />{p.bathroomType === "private" ? "Private bath" : "Shared bath"}</span>
          <span className="inline-flex items-center gap-1"><Users className="size-3.5" />{p.occupancyType === "single" ? "Single" : p.occupancyType === "shared" ? "Shared" : "Single/Shared"}</span>
        </div>
        <div className="mt-auto flex items-end justify-between gap-2 border-t pt-3">
          <p>
            <span className="text-xl font-bold text-foreground">{formatKwacha(p.priceMonthly)}</span>
            <span className="text-sm text-muted-foreground"> /month</span>
          </p>
          {p.landlordVerified && (
            <span className="relative z-10 inline-flex items-center gap-1 text-xs font-semibold text-brand-green" title="Landlord identity and property documents reviewed by BedSpaceZM">
              <BadgeCheck className="size-4" /> Verified
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

export function PropertyGrid({ items, favourites, className }: { items: PropertyCardData[]; favourites?: Set<string>; className?: string }) {
  return (
    <div className={cn("grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4", className)}>
      {items.map((p, i) => (
        <PropertyCard key={p.id} p={p} favourited={favourites?.has(p.id)} priority={i < 2} />
      ))}
    </div>
  );
}
