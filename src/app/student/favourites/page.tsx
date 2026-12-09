import Link from "next/link";
import { Heart } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState } from "@/components/common/empty-state";
import { PropertyGrid } from "@/components/property/property-card";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/server/session";
import { favouriteProperties } from "@/server/queries/user";

export default async function FavouritesPage() {
  const me = await requireRole("student");
  const items = await favouriteProperties(me.id);
  return (
    <>
      <PageHeader title="Saved properties" description="Accommodation you've saved for later." />
      {items.length ? (
        <PropertyGrid items={items} favourites={new Set(items.map((i) => i.id))} className="xl:grid-cols-3" />
      ) : (
        <EmptyState icon={Heart} title="No saved properties" description="Tap the heart on any listing to save it here." action={<Button asChild><Link href="/search">Browse accommodation</Link></Button>} />
      )}
    </>
  );
}
