"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Heart, MessageSquareText, CalendarCheck, CreditCard, User, Building2, ShieldCheck, Bell, Settings,
  Users, Flag, GraduationCap, FileBarChart, ScrollText, Wallet, Plus, ShieldAlert,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS = { LayoutDashboard, Heart, MessageSquareText, CalendarCheck, CreditCard, User, Building2, ShieldCheck, Bell, Settings, Users, Flag, GraduationCap, FileBarChart, ScrollText, Wallet, Plus, ShieldAlert };
export type NavItem = { href: string; label: string; icon: keyof typeof ICONS; badge?: number; exact?: boolean };

export function SideNav({ items, title }: { items: NavItem[]; title: string }) {
  const path = usePathname();
  const active = (i: NavItem) => (i.exact ? path === i.href : path === i.href || path.startsWith(`${i.href}/`));
  return (
    <>
      <nav className="scrollbar-none -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 lg:hidden" aria-label={`${title} navigation`}>
        {items.map((i) => {
          const Icon = ICONS[i.icon];
          return (
            <Link key={i.href} href={i.href} className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium", active(i) ? "border-brand-blue bg-brand-blue text-white" : "bg-white")}>
              <Icon className="size-4" /> {i.label}
              {!!i.badge && <span className="rounded-full bg-brand-orange px-1.5 text-[11px] font-bold text-white">{i.badge}</span>}
            </Link>
          );
        })}
      </nav>
      <aside className="hidden lg:block">
        <div className="sticky top-24 rounded-2xl border bg-white p-3 shadow-card">
          <p className="px-3 pb-2 pt-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</p>
          <nav className="grid gap-0.5" aria-label={`${title} navigation`}>
            {items.map((i) => {
              const Icon = ICONS[i.icon];
              return (
                <Link key={i.href} href={i.href} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors", active(i) ? "bg-brand-blue-50 text-brand-blue" : "text-foreground/80 hover:bg-surface")}>
                  <Icon className="size-[18px]" /> <span className="flex-1">{i.label}</span>
                  {!!i.badge && <span className="rounded-full bg-brand-orange px-2 text-[11px] font-bold text-white">{i.badge}</span>}
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>
    </>
  );
}
