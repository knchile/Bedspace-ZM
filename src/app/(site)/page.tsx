import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  BellRing,
  Building2,
  CalendarCheck,
  GraduationCap,
  HeartHandshake,
  LineChart,
  MapPin,
  MessageSquareText,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { HeroSearch } from "@/components/search/hero-search";
import { PropertyGrid } from "@/components/property/property-card";
import { Avatar } from "@/components/ui/avatar";
import {
  activeInstitutions,
  featuredProperties,
  institutionsWithInventory,
  platformStats,
  recentProperties,
  townsWithInventory,
  verifiedLandlords,
} from "@/server/queries/properties";
import { getFavouriteIds } from "@/server/queries/user";
import { getCurrentUser } from "@/server/session";
import { SITE } from "@/lib/constants";
import { formatKwacha, townSlug } from "@/lib/utils";

export const revalidate = 300;

export default async function HomePage() {
  const [featured, recent, towns, insts, allInst, landlords, stats, user] = await Promise.all([
    featuredProperties(8),
    recentProperties(8),
    townsWithInventory(),
    institutionsWithInventory(),
    activeInstitutions(),
    verifiedLandlords(6),
    platformStats(),
    getCurrentUser(),
  ]);
  const favs = user?.role === "student" ? await getFavouriteIds(user.id) : new Set<string>();
  const townOptions = Array.from(new Set([...towns.map((t) => t.town), ...allInst.map((i) => i.town)])).sort();
  const popular = insts.filter((i) => i.count > 0).slice(0, 8);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE.domain,
    url: SITE.url,
    potentialAction: { "@type": "SearchAction", target: `${SITE.url}/search?q={search_term_string}`, "query-input": "required name=search_term_string" },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* HERO */}
      <section className="hero-pattern relative overflow-hidden">
        <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-brand-orange/20 blur-3xl" />
        <div className="container-page relative pb-16 pt-12 sm:pb-24 sm:pt-20 lg:pb-28">
          <div className="max-w-3xl animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white ring-1 ring-white/25 backdrop-blur">
              <ShieldCheck className="size-4 text-brand-orange" /> Verified landlords · Zambia-wide
            </span>
            <h1 className="mt-5 text-[34px] font-extrabold leading-[1.1] text-white sm:text-5xl lg:text-6xl">
              Find Your Perfect <span className="text-brand-orange">Student Accommodation</span>
            </h1>
            <p className="mt-4 max-w-2xl text-base text-white/85 sm:text-lg">
              Search affordable, safe and verified hostels, boarding houses, bedsitters and self-contained rooms near UNZA, CBU, Mulungushi and colleges across Zambia.
            </p>
          </div>
          <HeroSearch towns={townOptions} institutions={allInst.map((i) => ({ slug: i.slug, name: i.name, shortName: i.shortName, town: i.town }))} className="mt-8 max-w-5xl animate-fade-up [animation-delay:120ms]" />
          <div className="mt-6 flex flex-wrap items-center gap-2 text-sm text-white/80">
            <span className="font-medium">Popular:</span>
            {["unza", "cbu", "mulungushi-university", "evelyn-hone-college"].map((s) => {
              const i = allInst.find((x) => x.slug === s);
              return i ? (
                <Link key={s} href={`/accommodation/near/${s}`} className="rounded-full bg-white/10 px-3 py-1 ring-1 ring-white/20 transition hover:bg-white/20">
                  Near {i.shortName ?? i.name}
                </Link>
              ) : null;
            })}
          </div>
          <dl className="mt-10 grid max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              [stats.listings, "Active listings"],
              [stats.landlords, "Verified landlords"],
              [stats.towns, "Towns covered"],
              [stats.institutions, "Institutions"],
            ].map(([v, l]) => (
              <div key={l as string} className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur">
                <dt className="text-xs text-white/70">{l}</dt>
                <dd className="mt-1 text-2xl font-bold text-white">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* FEATURED */}
      {featured.length > 0 && (
        <section className="container-page py-14 sm:py-20">
          <SectionHeading eyebrow="Featured" title="Featured accommodation" description="Hand-picked listings from landlords on BedSpaceZM." href="/search" />
          <PropertyGrid items={featured} favourites={favs} />
        </section>
      )}

      {/* RECENT */}
      <section className={featured.length ? "bg-surface py-14 sm:py-20" : "py-14 sm:py-20"}>
        <div className="container-page">
          <SectionHeading eyebrow="Just listed" title="Recently added properties" description="Fresh listings from landlords across Zambia." href="/search?sort=newest" />
          {recent.length ? (
            <PropertyGrid items={recent} favourites={favs} />
          ) : (
            <div className="rounded-2xl border border-dashed bg-white p-10 text-center">
              <Building2 className="mx-auto size-10 text-brand-blue" />
              <p className="mt-3 font-semibold">Listings are coming soon</p>
              <p className="mt-1 text-sm text-muted-foreground">Are you a landlord? Be among the first to list your property.</p>
              <Button asChild className="mt-5"><Link href="/list-your-property">List your property</Link></Button>
            </div>
          )}
        </div>
      </section>

      {/* POPULAR LOCATIONS */}
      <section className="container-page py-14 sm:py-20">
        <SectionHeading eyebrow="Explore" title="Popular university locations" description="Accommodation close to where you study." href="/accommodation" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(popular.length ? popular : insts.slice(0, 8)).map((i, idx) => (
            <Link
              key={i.id}
              href={i.count > 0 ? `/accommodation/near/${i.slug}` : `/search?institution=${i.slug}`}
              className="group relative overflow-hidden rounded-2xl p-5 text-white shadow-card transition hover:-translate-y-0.5 hover:shadow-card-hover"
              style={{ background: ["linear-gradient(135deg,#1455A0,#0e3f78)", "linear-gradient(135deg,#159447,#0f7537)", "linear-gradient(135deg,#F28C28,#d9741a)", "linear-gradient(135deg,#0e3f78,#159447)"][idx % 4] }}
            >
              <GraduationCap className="absolute -right-3 -top-3 size-24 opacity-15 transition group-hover:scale-110" />
              <p className="text-xs font-semibold uppercase tracking-wider text-white/75">{i.town}</p>
              <h3 className="mt-1 text-xl font-bold">{i.shortName ?? i.name}</h3>
              <p className="mt-0.5 line-clamp-1 text-sm text-white/80">{i.name}</p>
              <p className="mt-6 flex items-center justify-between text-sm font-semibold">
                <span>{i.count > 0 ? `${i.count} listing${i.count > 1 ? "s" : ""}${i.minPrice ? ` · from ${formatKwacha(i.minPrice)}` : ""}` : "Search nearby"}</span>
                <ArrowRight className="size-4 transition group-hover:translate-x-1" />
              </p>
            </Link>
          ))}
        </div>
        {towns.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-2">
            {towns.slice(0, 10).map((t) => (
              <Link key={t.town} href={`/accommodation/in/${townSlug(t.town)}`} className="inline-flex items-center gap-1.5 rounded-full border bg-white px-4 py-2 text-sm font-medium hover:border-brand-green hover:text-brand-green">
                <MapPin className="size-4 text-brand-orange" /> Student accommodation in {t.town} <span className="text-muted-foreground">({t.count})</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* HOW IT WORKS */}
      <section className="bg-surface py-14 sm:py-20">
        <div className="container-page">
          <SectionHeading eyebrow="Simple" title="How BedSpaceZM works" description="From search to move-in in four easy steps." center />
          <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Search, title: "Search", body: "Filter by town, institution, price, Wi‑Fi, water, electricity and more." },
              { icon: MessageSquareText, title: "Enquire", body: "Message landlords on the platform, WhatsApp or call to ask questions and arrange viewings." },
              { icon: CalendarCheck, title: "Request a booking", body: "Pick your move-in date and send a booking request. Track its status in your dashboard." },
              { icon: HeartHandshake, title: "Confirm & move in", body: "Once accepted, confirm your booking and get ready to move in." },
            ].map((s, i) => (
              <li key={s.title} className="relative rounded-2xl border bg-white p-6 shadow-card">
                <span className="absolute right-5 top-5 text-4xl font-extrabold text-surface">{i + 1}</span>
                <div className="flex size-12 items-center justify-center rounded-2xl bg-brand-green-50 text-brand-green"><s.icon className="size-6" /></div>
                <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* VERIFIED LANDLORDS */}
      <section className="container-page py-14 sm:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-brand-green">Trust & safety</p>
            <h2 className="mt-2 text-3xl font-bold sm:text-4xl">Verified landlords you can trust</h2>
            <p className="mt-4 text-muted-foreground">
              Our team manually reviews each landlord&apos;s NRC or passport and proof of ownership or authority to rent before awarding the <strong className="text-brand-green">Verified</strong> badge. Uploading documents alone never earns a badge.
            </p>
            <ul className="mt-6 grid gap-3">
              {["Identity documents checked by a real person", "Proof of ownership or authority to rent", "Report suspicious listings in one tap", "Private documents are never shown publicly"].map((t) => (
                <li key={t} className="flex items-center gap-3 text-sm font-medium"><BadgeCheck className="size-5 text-brand-green" />{t}</li>
              ))}
            </ul>
            <Button asChild variant="outline" className="mt-7"><Link href="/safety">Student safety tips <ArrowRight /></Link></Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {landlords.length ? (
              landlords.map((l) => (
                <Link key={l.id} href={`/landlords/${l.id}`} className="flex items-center gap-3 rounded-2xl border bg-white p-4 shadow-card transition hover:shadow-card-hover">
                  <Avatar name={l.businessName ?? l.name} className="size-12 text-base" />
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{l.businessName ?? l.name}</p>
                    <p className="flex items-center gap-1 text-xs font-semibold text-brand-green"><BadgeCheck className="size-3.5" />Verified landlord</p>
                    <p className="text-xs text-muted-foreground">{l.listings} listing{l.listings === 1 ? "" : "s"}{l.town ? ` · ${l.town}` : ""}</p>
                  </div>
                </Link>
              ))
            ) : (
              <div className="col-span-2 rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">Verified landlords will appear here.</div>
            )}
          </div>
        </div>
      </section>

      {/* BENEFITS */}
      <section className="bg-surface py-14 sm:py-20">
        <div className="container-page grid gap-6 lg:grid-cols-2">
          <BenefitCard
            tone="green"
            title="Benefits for students"
            cta={{ href: "/register?role=student", label: "Create a free student account" }}
            items={[
              { icon: ShieldCheck, text: "Verified landlords and reported-listing reviews" },
              { icon: Banknote, text: "Transparent monthly prices in Kwacha" },
              { icon: GraduationCap, text: "Search by your university or college" },
              { icon: BellRing, text: "Booking updates and notifications" },
              { icon: Smartphone, text: "Works great on any smartphone" },
            ]}
          />
          <BenefitCard
            tone="blue"
            title="Benefits for landlords"
            cta={{ href: "/list-your-property", label: "List your property" }}
            items={[
              { icon: Users, text: "Reach students from every major institution" },
              { icon: BadgeCheck, text: "Stand out with a Verified badge" },
              { icon: MessageSquareText, text: "Manage enquiries and bookings in one place" },
              { icon: LineChart, text: "See views and listing performance" },
              { icon: Sparkles, text: "Boost visibility with featured listings" },
            ]}
          />
        </div>
      </section>

      {/* TESTIMONIALS (SAMPLE) */}
      <section className="container-page py-14 sm:py-20">
        <SectionHeading eyebrow="Testimonials" title="What students and landlords say" center />
        <p className="-mt-6 mb-8 text-center text-xs font-medium text-brand-orange-dark">
          Sample testimonials for illustration only. They will be replaced with real reviews from verified users.
        </p>
        <div className="grid gap-5 md:grid-cols-3">
          {[
            { name: "Sample Student", role: "2nd year, UNZA", quote: "I found a self-contained room 10 minutes from campus and could see the landlord was verified before I paid anything." },
            { name: "Sample Landlord", role: "Boarding house owner, Kitwe", quote: "Students now find my rooms easily, and I manage booking requests from my phone instead of endless calls." },
            { name: "Sample Parent", role: "Parent, Ndola", quote: "The verified badge and clear prices gave us peace of mind when choosing accommodation for our daughter." },
          ].map((t) => (
            <figure key={t.name} className="relative rounded-2xl border bg-white p-6 shadow-card">
              <span className="absolute right-4 top-4 rounded-full bg-brand-orange-50 px-2 py-0.5 text-[10px] font-bold uppercase text-brand-orange-dark">Sample</span>
              <div className="flex gap-0.5">{Array.from({ length: 5 }).map((_, i) => <Star key={i} className="size-4 fill-brand-orange text-brand-orange" />)}</div>
              <blockquote className="mt-4 text-[15px] leading-relaxed">&ldquo;{t.quote}&rdquo;</blockquote>
              <figcaption className="mt-5 flex items-center gap-3">
                <Avatar name={t.name} />
                <span><span className="block text-sm font-semibold">{t.name}</span><span className="block text-xs text-muted-foreground">{t.role}</span></span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* LANDLORD CTA */}
      <section className="container-page pb-16 sm:pb-24">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-orange to-[#e2701a] px-6 py-12 text-white sm:px-12 sm:py-16">
          <Building2 className="absolute -bottom-6 -right-6 size-56 opacity-15" />
          <div className="relative max-w-2xl">
            <h2 className="text-3xl font-bold sm:text-4xl">Have rooms for students?</h2>
            <p className="mt-3 text-white/90 sm:text-lg">List your hostel, boarding house or rooms on BedSpaceZM and reach thousands of students looking for accommodation.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild size="lg" variant="white"><Link href="/register?role=landlord">List your property</Link></Button>
              <Button asChild size="lg" variant="ghost" className="text-white hover:bg-white/15"><Link href="/list-your-property">Learn more <ArrowRight /></Link></Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function SectionHeading({ eyebrow, title, description, href, center }: { eyebrow: string; title: string; description?: string; href?: string; center?: boolean }) {
  return (
    <div className={`mb-8 flex flex-col gap-3 ${center ? "items-center text-center" : "sm:flex-row sm:items-end sm:justify-between"}`}>
      <div>
        <p className="text-sm font-semibold uppercase tracking-wider text-brand-green">{eyebrow}</p>
        <h2 className="mt-1.5 text-2xl font-bold sm:text-3xl">{title}</h2>
        {description && <p className="mt-1.5 text-muted-foreground">{description}</p>}
      </div>
      {href && (
        <Link href={href} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-blue hover:underline">
          View all <ArrowRight className="size-4" />
        </Link>
      )}
    </div>
  );
}

function BenefitCard({ title, items, cta, tone }: { title: string; items: { icon: typeof Search; text: string }[]; cta: { href: string; label: string }; tone: "green" | "blue" }) {
  return (
    <div className="rounded-3xl border bg-white p-7 shadow-card sm:p-9">
      <h3 className="text-2xl font-bold">{title}</h3>
      <ul className="mt-6 grid gap-4">
        {items.map((i) => (
          <li key={i.text} className="flex items-center gap-3">
            <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${tone === "green" ? "bg-brand-green-50 text-brand-green" : "bg-brand-blue-50 text-brand-blue"}`}>
              <i.icon className="size-5" />
            </span>
            <span className="text-[15px] font-medium">{i.text}</span>
          </li>
        ))}
      </ul>
      <Button asChild variant={tone === "green" ? "default" : "blue"} className="mt-7"><Link href={cta.href}>{cta.label} <ArrowRight /></Link></Button>
    </div>
  );
}
