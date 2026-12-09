import type { Metadata } from "next";
import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { Check } from "lucide-react";
import { db } from "@/db";
import { platformCharges } from "@/db/schema";
import { Button } from "@/components/ui/button";
import { formatKwacha } from "@/lib/utils";

export const metadata: Metadata = { title: "Pricing", description: "BedSpaceZM platform fees for students and landlords.", alternates: { canonical: "/pricing" } };
export const dynamic = "force-dynamic";

export default async function Pricing() {
  const active = (await db.select().from(platformCharges).where(eq(platformCharges.isActive, true)).orderBy(asc(platformCharges.amount))).filter((c) => c.amount > 0);
  return (
    <div className="container-page max-w-4xl py-10 sm:py-14">
      <h1 className="text-3xl font-extrabold sm:text-4xl">Simple, transparent pricing</h1>
      <p className="mt-3 text-muted-foreground">Searching and messaging are always free. BedSpaceZM never handles rent — you pay rent directly to your landlord.</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border bg-white p-6 shadow-card">
          <h2 className="font-bold">Free for everyone</h2>
          <ul className="mt-3 grid gap-2 text-sm">{["Search and filter listings", "Save favourites", "Enquiries and WhatsApp contact", "Landlord dashboard and analytics", "Landlord verification"].map((t) => <li key={t} className="flex gap-2"><Check className="size-4 text-brand-green" /> {t}</li>)}</ul>
        </div>
        <div className="rounded-2xl border bg-white p-6 shadow-card">
          <h2 className="font-bold">Platform fees</h2>
          {active.length ? (
            <ul className="mt-3 grid gap-3 text-sm">
              {active.map((c) => <li key={c.id} className="flex items-start justify-between gap-3"><span><span className="font-semibold">{c.name}</span>{c.description && <span className="block text-xs text-muted-foreground">{c.description}</span>}</span><span className="whitespace-nowrap font-bold text-brand-green">{formatKwacha(c.amount)}{c.durationDays ? ` / ${c.durationDays} days` : ""}</span></li>)}
            </ul>
          ) : <p className="mt-3 text-sm text-muted-foreground">There are currently no platform fees. All features are free.</p>}
        </div>
      </div>
      <Button asChild className="mt-8" variant="orange"><Link href="/register?role=landlord">List your property</Link></Button>
    </div>
  );
}
