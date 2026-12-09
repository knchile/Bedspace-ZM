import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, BarChart3, Camera, MessageCircle, ShieldCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { platformStats } from "@/server/queries/properties";

export const metadata: Metadata = { title: "List your student accommodation", description: "Reach students across Zambia. List hostels, rooms and boarding houses on BedSpaceZM.", alternates: { canonical: "/list-your-property" } };

const BENEFITS = [
  { icon: Users, t: "Reach students directly", d: "Be found by students searching near UNZA, CBU, Mulungushi, LAMU and other institutions." },
  { icon: BadgeCheck, t: "Stand out as verified", d: "Earn the Verified badge after our team reviews your ID and ownership documents." },
  { icon: Camera, t: "Professional listings", d: "Multiple photos, amenities, utilities and distance to campus — all on a mobile-friendly page." },
  { icon: MessageCircle, t: "Enquiries & WhatsApp", d: "Get enquiries in your dashboard and calls or WhatsApp messages from signed-in students." },
  { icon: BarChart3, t: "Track performance", d: "See views, enquiries and bookings for every listing." },
  { icon: ShieldCheck, t: "Your rent, your terms", d: "Students pay rent directly to you. BedSpaceZM never holds your money." },
];

export default async function ListYourProperty() {
  const s = await platformStats();
  return (
    <>
      <section className="bg-gradient-to-br from-brand-blue to-[#0f3f78] text-white">
        <div className="container-page py-14 sm:py-20">
          <h1 className="max-w-2xl text-3xl font-extrabold sm:text-5xl">Fill your rooms with students, faster</h1>
          <p className="mt-4 max-w-xl text-white/85">List your hostel, boarding house or rooms on Zambia&apos;s dedicated student accommodation marketplace.</p>
          <div className="mt-6 flex flex-wrap gap-3"><Button asChild variant="orange" size="lg"><Link href="/register?role=landlord">Create a free landlord account</Link></Button><Button asChild variant="white" size="lg"><Link href="/pricing">See pricing</Link></Button></div>
          {s.listings > 0 && <p className="mt-6 text-sm text-white/75">{s.listings} live listings · {s.towns} towns · {s.institutions} institutions</p>}
        </div>
      </section>
      <section className="container-page py-12">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {BENEFITS.map((b) => <div key={b.t} className="rounded-2xl border bg-white p-5 shadow-card"><b.icon className="size-6 text-brand-green" /><h2 className="mt-3 font-semibold">{b.t}</h2><p className="mt-1 text-sm text-muted-foreground">{b.d}</p></div>)}
        </div>
        <div className="mt-10 text-center"><Button asChild size="lg"><Link href="/how-it-works#landlords">How it works for landlords</Link></Button></div>
      </section>
    </>
  );
}
