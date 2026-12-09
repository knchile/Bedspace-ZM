"use client";
import Link from "next/link";
import { useState } from "react";
import { Menu, Search, MapPin, HelpCircle, Building2, LayoutDashboard, LogIn, UserPlus, Info, MessageCircle } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

export function MobileNav({ loggedIn, dashboard }: { loggedIn: boolean; dashboard: string | null }) {
  const [open, setOpen] = useState(false);
  const links = [
    { href: "/search", label: "Find accommodation", icon: Search },
    { href: "/accommodation", label: "Browse by location", icon: MapPin },
    { href: "/how-it-works", label: "How it works", icon: Info },
    { href: "/list-your-property", label: "For landlords", icon: Building2 },
    { href: "/faq", label: "FAQs", icon: HelpCircle },
    { href: "/contact", label: "Contact us", icon: MessageCircle },
  ];
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className="flex size-10 items-center justify-center rounded-xl hover:bg-surface lg:hidden" aria-label="Open menu">
        <Menu className="size-5" />
      </SheetTrigger>
      <SheetContent title="Menu">
        <nav className="grid gap-1" aria-label="Mobile">
          {links.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-[15px] font-medium hover:bg-surface">
              <l.icon className="size-5 text-brand-blue" /> {l.label}
            </Link>
          ))}
        </nav>
        <div className="mt-6 grid gap-2 border-t pt-6">
          {loggedIn && dashboard ? (
            <Link href={dashboard} onClick={() => setOpen(false)} className="flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-green font-semibold text-white">
              <LayoutDashboard className="size-5" /> My dashboard
            </Link>
          ) : (
            <>
              <Link href="/register" onClick={() => setOpen(false)} className="flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-green font-semibold text-white">
                <UserPlus className="size-5" /> Create free account
              </Link>
              <Link href="/login" onClick={() => setOpen(false)} className="flex h-12 items-center justify-center gap-2 rounded-xl border font-semibold">
                <LogIn className="size-5" /> Sign in
              </Link>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
