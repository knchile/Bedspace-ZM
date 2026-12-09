"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Building, GraduationCap, MapPin, Search, Wallet } from "lucide-react";
import { CATEGORIES, CATEGORY_KEYS } from "@/lib/constants";
import { cn } from "@/lib/utils";

function Cell({ icon: Icon, label, children }: { icon: typeof MapPin; label: string; children: React.ReactNode }) {
return (
  <label className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-4 py-3 transition-colors hover:bg-surface lg:rounded-none lg:py-2">
    <Icon className="size-5 shrink-0 text-brand-green" />
    <span className="grid min-w-0 flex-1">
      <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</span>
      {children}
    </span>
  </label>
)
}

type Inst = { slug: string; name: string; shortName: string | null; town: string };

export function HeroSearch({ towns, institutions, className }: { towns: string[]; institutions: Inst[]; className?: string }) {
  const router = useRouter();
  const [town, setTown] = useState("");
  const [institution, setInstitution] = useState("");
  const [category, setCategory] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  const filteredInst = town ? institutions.filter((i) => i.town === town) : institutions;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = new URLSearchParams();
    if (town) q.set("town", town);
    if (institution) q.set("institution", institution);
    if (category) q.set("category", category);
    if (maxPrice) q.set("maxPrice", maxPrice);
    router.push(`/search${q.size ? `?${q}` : ""}`);
  };

  const fieldCls = "w-full appearance-none bg-transparent text-[15px] font-medium text-foreground outline-none";
  return (
    <form onSubmit={submit} className={cn("rounded-2xl bg-white p-2 shadow-2xl shadow-black/20 lg:rounded-full lg:p-2", className)} role="search" aria-label="Search accommodation">
      <div className="grid gap-1 lg:flex lg:items-center lg:divide-x">
        <Cell icon={MapPin} label="Town / City">
          <select value={town} onChange={(e) => { setTown(e.target.value); setInstitution(""); }} className={fieldCls} aria-label="Town or city">
            <option value="">Any town</option>
            {towns.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </Cell>
        <Cell icon={GraduationCap} label="University / College">
          <select value={institution} onChange={(e) => setInstitution(e.target.value)} className={fieldCls} aria-label="Institution">
            <option value="">Any institution</option>
            {filteredInst.map((i) => <option key={i.slug} value={i.slug}>{i.shortName ? `${i.shortName} – ${i.name}` : i.name}</option>)}
          </select>
        </Cell>
        <Cell icon={Building} label="Type">
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={fieldCls} aria-label="Accommodation type">
            <option value="">All types</option>
            {CATEGORY_KEYS.map((c) => <option key={c} value={c}>{CATEGORIES[c].label}</option>)}
          </select>
        </Cell>
        <Cell icon={Wallet} label="Max price / month">
          <select value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} className={fieldCls} aria-label="Maximum price">
            <option value="">Any price</option>
            {[800, 1000, 1500, 2000, 2500, 3000, 4000].map((p) => <option key={p} value={p}>Up to K{p.toLocaleString()}</option>)}
          </select>
        </Cell>
        <div className="p-1 lg:pl-2">
          <button type="submit" className="flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-brand-green px-7 text-base font-semibold text-white shadow-lg shadow-brand-green/30 transition hover:bg-brand-green-dark active:scale-[0.98] lg:h-14 lg:rounded-full">
            <Search className="size-5" /> Search
          </button>
        </div>
      </div>
    </form>
  );
}
