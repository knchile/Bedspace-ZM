import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { eq, sql } from "drizzle-orm";
import {
  BadgeCheck, Bath, BedDouble, CalendarDays, CheckCircle2, ChevronRight, Droplets, GraduationCap, MapPin, MessageCircle,
  Phone, ShieldAlert, Sofa, Star, Users, Wifi, Zap, Lock, Wallet,
} from "lucide-react";
import { db } from "@/db";
import { properties, bookings } from "@/db/schema";
import { Gallery } from "@/components/property/gallery";
import { FavouriteButton } from "@/components/property/favourite-button";
import { BookingButton, EnquiryButton, ReportButton } from "@/components/property/property-actions";
import { ReviewForm } from "@/components/property/review-form";
import { PropertyGrid } from "@/components/property/property-card";
import { VerificationBadge } from "@/components/common/status-badge";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getPropertyBySlug, similarProperties } from "@/server/queries/properties";
import { getFavouriteIds } from "@/server/queries/user";
import { getCurrentUser } from "@/server/session";
import { getActiveCharge } from "@/server/settings";
import { BATHROOM_LABELS, CATEGORIES, CHARGE_CODES, GENDER_LABELS, OCCUPANCY_LABELS, SITE } from "@/lib/constants";
import { formatDate, formatKwacha, whatsappLink } from "@/lib/utils";
import { and } from "drizzle-orm";

type P = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const { slug } = await params;
  const d = await getPropertyBySlug(slug);
  if (!d || d.property.status !== "published") return { title: "Property not found", robots: { index: false } };
  const p = d.property;
  const title = `${p.title} – ${formatKwacha(p.priceMonthly)}/month`;
  const description = `${CATEGORIES[p.category].label} in ${p.area}, ${p.town}${d.institution ? ` near ${d.institution.shortName ?? d.institution.name}` : ""}. ${p.description.slice(0, 120)}`;
  const img = d.images[0]?.url;
  return {
    title,
    description,
    alternates: { canonical: `/property/${p.slug}` },
    openGraph: { title, description, url: `/property/${p.slug}`, images: img ? [{ url: img }] : undefined },
  };
}

export default async function PropertyPage({ params }: { params: P }) {
  const { slug } = await params;
  const [d, user] = await Promise.all([getPropertyBySlug(slug), getCurrentUser()]);
  if (!d) notFound();
  const p = d.property;
  const isOwner = user?.id === p.landlordId;
  const isAdmin = user?.role === "admin";
  if ((p.status !== "published" || d.landlord.status !== "active") && !isOwner && !isAdmin) notFound();

  // Count a view (skip owners, admins and obvious bots).
  const ua = (await headers()).get("user-agent") ?? "";
  if (!isOwner && !isAdmin && p.status === "published" && !/bot|crawl|spider|preview/i.test(ua)) {
    await db.update(properties).set({ viewCount: sql`${properties.viewCount} + 1` }).where(eq(properties.id, p.id));
  }

  const viewer = !user ? "guest" : user.role === "student" ? "student" : "other";
  const [favs, similar, bookingFee, confirmed] = await Promise.all([
    user?.role === "student" ? getFavouriteIds(user.id) : Promise.resolve(new Set<string>()),
    similarProperties({ id: p.id, town: p.town, institutionId: p.institutionId }),
    getActiveCharge(CHARGE_CODES.booking),
    user?.role === "student"
      ? db.select({ id: bookings.id }).from(bookings).where(and(eq(bookings.propertyId, p.id), eq(bookings.studentId, user.id), eq(bookings.status, "confirmed"))).limit(1)
      : Promise.resolve([]),
  ]);
  const verified = d.landlordProfile?.verificationStatus === "verified";
  const rating = d.reviews.length ? d.reviews.reduce((a, r) => a + r.rating, 0) / d.reviews.length : null;
  const contactPhone = d.landlordProfile?.whatsapp ?? d.landlord.phone;
  const available = p.availableRooms > 0;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Accommodation",
    name: p.title,
    description: p.description,
    url: `${SITE.url}/property/${p.slug}`,
    image: d.images.map((i) => (i.url.startsWith("http") ? i.url : `${SITE.url}${i.url}`)),
    address: { "@type": "PostalAddress", addressLocality: p.town, addressRegion: p.province, streetAddress: p.area, addressCountry: "ZM" },
    ...(p.latitude && p.longitude ? { geo: { "@type": "GeoCoordinates", latitude: p.latitude, longitude: p.longitude } } : {}),
    amenityFeature: d.amenities.map((a) => ({ "@type": "LocationFeatureSpecification", name: a.name, value: true })),
    offers: { "@type": "Offer", price: p.priceMonthly, priceCurrency: "ZMW", availability: available ? "https://schema.org/InStock" : "https://schema.org/SoldOut" },
    ...(rating ? { aggregateRating: { "@type": "AggregateRating", ratingValue: rating.toFixed(1), reviewCount: d.reviews.length } } : {}),
  };

  const facts = [
    { icon: BedDouble, label: "Rooms available", value: `${p.availableRooms} of ${p.totalRooms}` },
    { icon: Users, label: "Occupancy", value: OCCUPANCY_LABELS[p.occupancyType] },
    { icon: Bath, label: "Bathroom", value: BATHROOM_LABELS[p.bathroomType] },
    { icon: Sofa, label: "Furnishing", value: p.furnished ? "Furnished" : "Unfurnished" },
    { icon: Users, label: "Gender policy", value: GENDER_LABELS[p.genderPolicy] },
    { icon: CalendarDays, label: "Available from", value: p.availableFrom ? formatDate(p.availableFrom) : "Now" },
  ];
  const utilities = [
    { icon: Zap, label: "Electricity", ok: p.hasElectricity },
    { icon: Droplets, label: "Water", ok: p.hasWater },
    { icon: Wifi, label: "Wi‑Fi", ok: p.hasWifi },
  ];

  return (
    <div className="pb-28 lg:pb-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      {(isOwner || isAdmin) && p.status !== "published" && (
        <div className="bg-amber-50 py-2 text-center text-sm font-medium text-amber-900">Preview — this listing is <strong>{p.status.replace("_", " ")}</strong> and not visible to the public.</div>
      )}
      <div className="container-page pt-4 sm:pt-6">
        <nav className="mb-4 flex items-center gap-1 overflow-hidden text-xs text-muted-foreground" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-foreground">Home</Link><ChevronRight className="size-3" />
          <Link href={`/search?town=${encodeURIComponent(p.town)}`} className="hover:text-foreground">{p.town}</Link><ChevronRight className="size-3" />
          <span className="truncate text-foreground">{p.title}</span>
        </nav>
        <Gallery images={d.images.map((i) => ({ id: i.id, url: i.url }))} title={p.title} />

        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_380px]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="blue">{CATEGORIES[p.category].label}</Badge>
              {verified && <Badge><BadgeCheck /> Verified landlord</Badge>}
              {available ? <Badge variant="default">{p.availableRooms} room{p.availableRooms > 1 ? "s" : ""} available</Badge> : <Badge variant="red">Fully booked</Badge>}
              {p.featuredUntil && p.featuredUntil > new Date() && <Badge variant="solidOrange">Featured</Badge>}
            </div>
            <h1 className="mt-3 text-2xl font-bold leading-tight sm:text-3xl">{p.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5"><MapPin className="size-4 text-brand-orange" />{[p.area, p.town, p.province !== p.town ? `${p.province} Province` : null].filter(Boolean).join(", ")}</span>
              {p.latitude != null && p.longitude != null && (
                <a href={`https://www.google.com/maps/search/?api=1&query=${p.latitude},${p.longitude}`} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-blue hover:underline">View on map</a>
              )}
              {d.institution && (
                <Link href={`/accommodation/near/${d.institution.slug}`} className="inline-flex items-center gap-1.5 hover:text-brand-blue">
                  <GraduationCap className="size-4 text-brand-green" />
                  {p.distanceKm != null ? `${p.distanceKm} km from ` : "Near "}{d.institution.name}
                </Link>
              )}
              {rating && <span className="inline-flex items-center gap-1 font-semibold text-foreground"><Star className="size-4 fill-brand-orange text-brand-orange" />{rating.toFixed(1)} ({d.reviews.length})</span>}
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {facts.map((f) => (
                <div key={f.label} className="rounded-2xl border bg-white p-4">
                  <f.icon className="size-5 text-brand-blue" />
                  <p className="mt-2 text-xs text-muted-foreground">{f.label}</p>
                  <p className="text-sm font-semibold">{f.value}</p>
                </div>
              ))}
            </div>

            <section className="mt-8">
              <h2 className="text-xl font-bold">About this accommodation</h2>
              <div className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-foreground/85">{p.description}</div>
            </section>

            <section className="mt-8">
              <h2 className="text-xl font-bold">Utilities</h2>
              <div className="mt-3 flex flex-wrap gap-3">
                {utilities.map((u) => (
                  <span key={u.label} className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium ${u.ok ? "border-brand-green/30 bg-brand-green-50 text-brand-green-dark" : "bg-surface text-muted-foreground line-through"}`}>
                    <u.icon className="size-4" /> {u.label}
                  </span>
                ))}
              </div>
            </section>

            {d.amenities.length > 0 && (
              <section className="mt-8">
                <h2 className="text-xl font-bold">Facilities & amenities</h2>
                <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {d.amenities.map((a) => (
                    <li key={a.id} className="flex items-center gap-2.5 text-[15px]"><CheckCircle2 className="size-5 text-brand-green" />{a.name}</li>
                  ))}
                </ul>
              </section>
            )}

            <section className="mt-8 rounded-2xl border bg-surface/60 p-5">
              <h2 className="flex items-center gap-2 font-semibold"><ShieldAlert className="size-5 text-brand-orange" /> Stay safe</h2>
              <ul className="mt-2 grid gap-1 text-sm text-muted-foreground">
                <li>• Always view the room in person before paying rent or a deposit.</li>
                <li>• Get a written receipt for any money paid directly to a landlord.</li>
                <li>• BedSpaceZM never asks you to send rent to a personal number on our behalf.</li>
              </ul>
            </section>

            <section className="mt-10">
              <h2 className="text-xl font-bold">Reviews {d.reviews.length > 0 && <span className="text-muted-foreground">({d.reviews.length})</span>}</h2>
              {d.reviews.length ? (
                <div className="mt-4 grid gap-4">
                  {d.reviews.map((r) => (
                    <div key={r.id} className="rounded-2xl border bg-white p-4">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-2 text-sm font-semibold"><Avatar name={r.studentName} className="size-8 text-xs" />{r.studentName}</span>
                        <span className="flex">{Array.from({ length: 5 }).map((_, i) => <Star key={i} className={`size-4 ${i < r.rating ? "fill-brand-orange text-brand-orange" : "text-border"}`} />)}</span>
                      </div>
                      <p className="mt-2 text-sm">{r.comment}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{formatDate(r.createdAt)}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">No reviews yet. Only students with a confirmed booking can leave a review.</p>
              )}
              {confirmed.length > 0 && <ReviewForm propertyId={p.id} />}
            </section>
            <div className="mt-8"><ReportButton propertyId={p.id} /></div>
          </div>

          {/* Sidebar */}
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-3xl border bg-white p-5 shadow-card sm:p-6">
              <p className="flex items-baseline gap-1"><span className="text-3xl font-extrabold">{formatKwacha(p.priceMonthly)}</span><span className="text-muted-foreground">/ month</span></p>
              {p.depositAmount ? <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground"><Wallet className="size-4" />Deposit: {formatKwacha(p.depositAmount)} (paid to landlord)</p> : null}
              <div className="mt-5 grid gap-2.5">
                <BookingButton propertyId={p.id} slug={p.slug} viewer={viewer} available={available} bookingFee={bookingFee?.amount ?? null} />
                <EnquiryButton propertyId={p.id} slug={p.slug} viewer={viewer} title={p.title} />
                {viewer === "student" && contactPhone && (
                  <div className="grid grid-cols-2 gap-2.5">
                    <Button asChild variant="secondary"><a href={whatsappLink(contactPhone, `Hello, I found your listing "${p.title}" on BedSpaceZM. Is a room available?`)} target="_blank" rel="noopener noreferrer"><MessageCircle /> WhatsApp</a></Button>
                    <Button asChild variant="secondary"><a href={`tel:+${d.landlord.phone}`}><Phone /> Call</a></Button>
                  </div>
                )}
                {viewer === "guest" && (
                  <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground"><Lock className="size-3.5" /> Sign in as a student to see WhatsApp & phone contacts</p>
                )}
                {viewer === "student" && <FavouriteButton propertyId={p.id} initial={favs.has(p.id)} variant="button" />}
                {isOwner && <Button asChild variant="outline"><Link href={`/landlord/properties/${p.id}/edit`}>Edit this listing</Link></Button>}
                {isAdmin && <Button asChild variant="outline"><Link href={`/admin/properties/${p.id}`}>Moderate listing</Link></Button>}
              </div>
            </div>

            <div className="mt-4 rounded-3xl border bg-white p-5 shadow-card">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Listed by</p>
              <Link href={`/landlords/${d.landlord.id}`} className="mt-3 flex items-center gap-3">
                <Avatar name={d.landlordProfile?.businessName ?? d.landlord.name} className="size-12 text-base" />
                <span className="min-w-0">
                  <span className="block truncate font-semibold hover:underline">{d.landlordProfile?.businessName ?? d.landlord.name}</span>
                  <span className="block text-xs text-muted-foreground">Member since {formatDate(d.landlord.createdAt)}</span>
                </span>
              </Link>
              <div className="mt-3"><VerificationBadge status={d.landlordProfile?.verificationStatus ?? "unverified"} /></div>
              {!verified && <p className="mt-2 text-xs text-muted-foreground">This landlord has not yet been verified by BedSpaceZM. Take extra care and view the property before paying.</p>}
            </div>
          </aside>
        </div>

        {similar.length > 0 && (
          <section className="mt-16">
            <h2 className="mb-6 text-2xl font-bold">Similar accommodation nearby</h2>
            <PropertyGrid items={similar} favourites={favs} />
          </section>
        )}
      </div>

      {/* Mobile sticky CTA */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-white/95 p-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-3">
          <p className="shrink-0"><span className="block text-lg font-extrabold leading-tight">{formatKwacha(p.priceMonthly)}</span><span className="text-xs text-muted-foreground">per month</span></p>
          <div className="flex-1"><BookingButton propertyId={p.id} slug={p.slug} viewer={viewer} available={available} bookingFee={bookingFee?.amount ?? null} /></div>
        </div>
      </div>
    </div>
  );
}
