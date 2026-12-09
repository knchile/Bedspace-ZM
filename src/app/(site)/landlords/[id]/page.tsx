import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { CalendarDays, MapPin } from "lucide-react";
import { db } from "@/db";
import { landlordProfiles, users } from "@/db/schema";
import { PropertyGrid } from "@/components/property/property-card";
import { VerificationBadge } from "@/components/common/status-badge";
import { EmptyState } from "@/components/common/empty-state";
import { Avatar } from "@/components/ui/avatar";
import { propertiesByLandlord } from "@/server/queries/properties";
import { getFavouriteIds } from "@/server/queries/user";
import { getCurrentUser } from "@/server/session";
import { formatDate } from "@/lib/utils";
import { Home } from "lucide-react";

type P = { params: Promise<{ id: string }> };

/** Public landlord profile. Deliberately exposes no phone, email or verification documents. */
const getLandlord = cache(async (id: string) => {
  if (!z.uuid().safeParse(id).success) return null;
  const [row] = await db
    .select({ id: users.id, name: users.name, createdAt: users.createdAt, p: landlordProfiles })
    .from(users)
    .innerJoin(landlordProfiles, eq(landlordProfiles.userId, users.id))
    .where(and(eq(users.id, id), eq(users.role, "landlord"), eq(users.status, "active")));
  return row ?? null;
});

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const l = await getLandlord((await params).id);
  if (!l) return { title: "Not found", robots: { index: false } };
  const display = l.p.businessName ?? l.name;
  return { title: `${display} — landlord profile`, description: `Student accommodation listed by ${display}${l.p.town ? ` in ${l.p.town}` : ""} on BedSpaceZM.`, alternates: { canonical: `/landlords/${l.id}` } };
}

export default async function LandlordProfile({ params }: P) {
  const l = await getLandlord((await params).id);
  if (!l) notFound();
  const [listings, user] = await Promise.all([propertiesByLandlord(l.id), getCurrentUser()]);
  const favs = user?.role === "student" ? await getFavouriteIds(user.id) : new Set<string>();
  const display = l.p.businessName ?? l.name;
  return (
    <div className="container-page py-8 sm:py-12">
      <section className="flex flex-col gap-5 rounded-3xl border bg-white p-6 shadow-card sm:flex-row sm:items-center">
        <Avatar name={display} className="size-20 text-2xl" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-extrabold">{display}</h1><VerificationBadge status={l.p.verificationStatus} /></div>
          {l.p.businessName && <p className="text-sm text-muted-foreground">Managed by {l.name}</p>}
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            {l.p.town && <span className="flex items-center gap-1"><MapPin className="size-4" /> {l.p.town}{l.p.province ? `, ${l.p.province}` : ""}</span>}
            <span className="flex items-center gap-1"><CalendarDays className="size-4" /> Member since {formatDate(l.createdAt)}</span>
          </p>
          {l.p.bio && <p className="mt-3 max-w-3xl whitespace-pre-line text-sm">{l.p.bio}</p>}
          {l.p.verificationStatus === "verified" && <p className="mt-3 text-xs text-muted-foreground">BedSpaceZM checked this landlord&apos;s identity and property ownership documents on {formatDate(l.p.verifiedAt)}. Always view a room before paying rent.</p>}
        </div>
      </section>
      <h2 className="mt-10 text-xl font-bold">Listings ({listings.length})</h2>
      <div className="mt-4">{listings.length ? <PropertyGrid items={listings} favourites={favs} /> : <EmptyState icon={Home} title="No live listings right now" />}</div>
    </div>
  );
}
