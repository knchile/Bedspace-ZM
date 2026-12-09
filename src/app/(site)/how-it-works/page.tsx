import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, CalendarCheck, Home, MessageCircle, Search, ShieldCheck, Upload, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "How it works", description: "How students find and book accommodation, and how landlords list rooms on BedSpaceZM.", alternates: { canonical: "/how-it-works" } };

const STUDENT = [
  { icon: Search, t: "Search", d: "Filter by town, institution, budget, room type, Wi‑Fi, water, electricity and more." },
  { icon: MessageCircle, t: "Ask questions", d: "Send an enquiry in-app or chat to the landlord on WhatsApp once you're signed in." },
  { icon: CalendarCheck, t: "Request a booking", d: "Choose your move-in date. The landlord accepts or declines — a room is held for you once accepted." },
  { icon: ShieldCheck, t: "Confirm & move in", d: "Confirm the booking (paying any small platform booking fee shown). View the room and pay rent directly to the landlord." },
];
const LANDLORD = [
  { icon: Home, t: "Create your listing", d: "Add photos, prices, rooms available, utilities and distance to campus." },
  { icon: Upload, t: "Get verified", d: "Upload your NRC and proof of ownership. An administrator reviews them and awards the Verified badge." },
  { icon: BadgeCheck, t: "Go live", d: "Listings are reviewed for quality, then published to thousands of students searching." },
  { icon: Wallet, t: "Manage bookings", d: "Accept or decline requests, update availability and track performance from your dashboard." },
];

function Steps({ items }: { items: typeof STUDENT }) {
  return (
    <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((s, i) => (
        <li key={s.t} className="rounded-2xl border bg-white p-5 shadow-card">
          <div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-brand-green-50 text-brand-green"><s.icon className="size-5" /></span><span className="text-xs font-bold text-muted-foreground">STEP {i + 1}</span></div>
          <h3 className="mt-3 font-semibold">{s.t}</h3><p className="mt-1 text-sm text-muted-foreground">{s.d}</p>
        </li>
      ))}
    </ol>
  );
}

export default function HowItWorks() {
  return (
    <div className="container-page py-10 sm:py-14">
      <h1 className="text-3xl font-extrabold sm:text-4xl">How BedSpaceZM works</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">A simple, transparent marketplace connecting students with landlords across Zambia. BedSpaceZM never collects or holds your rent.</p>
      <section className="mt-10"><h2 className="text-xl font-bold">For students</h2><Steps items={STUDENT} /><Button asChild className="mt-6"><Link href="/search">Find a room</Link></Button></section>
      <section id="landlords" className="mt-14 scroll-mt-24"><h2 className="text-xl font-bold">For landlords</h2><Steps items={LANDLORD} /><Button asChild variant="orange" className="mt-6"><Link href="/list-your-property">List your property</Link></Button></section>
    </div>
  );
}
