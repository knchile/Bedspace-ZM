import Link from "next/link";
import Image from "next/image";
import { desc, eq, sql } from "drizzle-orm";
import { Building2, Eye, Pencil, Plus } from "lucide-react";
import { db } from "@/db";
import { properties } from "@/db/schema";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState } from "@/components/common/empty-state";
import { PropertyStatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/server/session";
import { CATEGORIES } from "@/lib/constants";
import { formatKwacha } from "@/lib/utils";

export default async function LandlordProperties() {
  const me = await requireRole("landlord");
  const rows = await db
    .select({
      p: properties,
      cover: sql<string | null>`(select url from property_images pi where pi.property_id = ${properties.id} order by sort_order, created_at limit 1)`,
      photos: sql<number>`(select count(*)::int from property_images pi where pi.property_id = ${properties.id})`,
    })
    .from(properties)
    .where(eq(properties.landlordId, me.id))
    .orderBy(desc(properties.updatedAt));
  return (
    <>
      <PageHeader title="My properties" description="Add, edit and manage your listings." actions={<Button asChild variant="orange"><Link href="/landlord/properties/new"><Plus /> Add property</Link></Button>} />
      {rows.length ? (
        <div className="grid gap-3">
          {rows.map(({ p, cover, photos }) => (
            <div key={p.id} className="flex flex-col gap-4 rounded-2xl border bg-white p-3 shadow-card sm:flex-row sm:items-center">
              <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl bg-surface sm:w-40">
                {cover ? <Image src={cover} alt="" fill className="object-cover" sizes="160px" unoptimized={cover.startsWith("/uploads/")} /> : <div className="flex h-full items-center justify-center text-xs text-muted-foreground">No photos</div>}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><PropertyStatusBadge status={p.status} />{p.featuredUntil && p.featuredUntil > new Date() && <span className="rounded-full bg-brand-orange px-2 py-0.5 text-[11px] font-bold text-white">Featured</span>}</div>
                <p className="mt-1.5 truncate font-semibold">{p.title}</p>
                <p className="text-sm text-muted-foreground">{CATEGORIES[p.category].label} · {p.area}, {p.town} · {formatKwacha(p.priceMonthly)}/mo</p>
                <p className="text-xs text-muted-foreground">{p.availableRooms}/{p.totalRooms} available · {photos} photos · {p.viewCount} views</p>
                {p.status === "rejected" && p.rejectionReason && <p className="mt-1 text-xs text-destructive">Reason: {p.rejectionReason}</p>}
              </div>
              <div className="flex gap-2 sm:flex-col">
                <Button asChild size="sm" variant="outline" className="flex-1"><Link href={`/landlord/properties/${p.id}/edit`}><Pencil /> Manage</Link></Button>
                <Button asChild size="sm" variant="ghost" className="flex-1"><Link href={`/property/${p.slug}`}><Eye /> View</Link></Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState icon={Building2} title="No properties yet" description="List your first property in a few minutes. It's free to create a listing." action={<Button asChild variant="orange"><Link href="/landlord/properties/new"><Plus /> Add property</Link></Button>} />
      )}
    </>
  );
}
