"use client";
import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { NativeSelect } from "@/components/ui/native-select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CATEGORIES, CATEGORY_KEYS, PROVINCES } from "@/lib/constants";

type Inst = { slug: string; name: string; shortName: string | null };
type Values = Record<string, string | undefined>;

function FilterForm({ values, towns, institutions, onSubmit }: { values: Values; towns: string[]; institutions: Inst[]; onSubmit?: () => void }) {
  const Check = ({ name, label, value = "1" }: { name: string; label: string; value?: string }) => (
    <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1 py-1.5 text-sm">
      <input type="checkbox" name={name} value={value} defaultChecked={values[name] === value} className="size-4 accent-[#159447]" />
      {label}
    </label>
  );
  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <fieldset className="grid gap-2 border-b pb-5">
      <legend className="mb-2 text-sm font-semibold">{title}</legend>
      {children}
    </fieldset>
  );
  return (
    <form action="/search" method="get" className="grid gap-5" onSubmit={onSubmit}>
      {values.q && <input type="hidden" name="q" value={values.q} />}
      {values.sort && <input type="hidden" name="sort" value={values.sort} />}
      <Section title="Location">
        <NativeSelect name="province" defaultValue={values.province ?? ""} aria-label="Province">
          <option value="">All provinces</option>
          {PROVINCES.map((p) => <option key={p} value={p}>{p}</option>)}
        </NativeSelect>
        <NativeSelect name="town" defaultValue={values.town ?? ""} aria-label="Town">
          <option value="">All towns</option>
          {towns.map((t) => <option key={t} value={t}>{t}</option>)}
        </NativeSelect>
        <NativeSelect name="institution" defaultValue={values.institution ?? ""} aria-label="Institution">
          <option value="">Any university / college</option>
          {institutions.map((i) => <option key={i.slug} value={i.slug}>{i.shortName ? `${i.shortName} – ${i.name}` : i.name}</option>)}
        </NativeSelect>
        <NativeSelect name="maxDistance" defaultValue={values.maxDistance ?? ""} aria-label="Distance from institution">
          <option value="">Any distance from institution</option>
          {["1", "2", "3", "5", "10"].map((d) => <option key={d} value={d}>Within {d} km</option>)}
        </NativeSelect>
      </Section>
      <Section title="Accommodation type">
        <NativeSelect name="category" defaultValue={values.category ?? ""} aria-label="Category">
          <option value="">All types</option>
          {CATEGORY_KEYS.map((c) => <option key={c} value={c}>{CATEGORIES[c].label}</option>)}
        </NativeSelect>
        <NativeSelect name="occupancy" defaultValue={values.occupancy ?? ""} aria-label="Occupancy">
          <option value="">Single or shared</option>
          <option value="single">Single occupancy</option>
          <option value="shared">Shared occupancy</option>
        </NativeSelect>
        <NativeSelect name="gender" defaultValue={values.gender ?? ""} aria-label="Gender">
          <option value="">Any gender policy</option>
          <option value="female">Female-friendly</option>
          <option value="male">Male-friendly</option>
        </NativeSelect>
      </Section>
      <Section title="Monthly price (K)">
        <div className="grid grid-cols-2 gap-2">
          <Input type="number" inputMode="numeric" name="minPrice" placeholder="Min" min={0} defaultValue={values.minPrice} aria-label="Minimum price" />
          <Input type="number" inputMode="numeric" name="maxPrice" placeholder="Max" min={0} defaultValue={values.maxPrice} aria-label="Maximum price" />
        </div>
      </Section>
      <Section title="Facilities">
        <Check name="electricity" label="Electricity available" />
        <Check name="water" label="Water available" />
        <Check name="wifi" label="Wi‑Fi" />
        <NativeSelect name="furnished" defaultValue={values.furnished ?? ""} aria-label="Furnished">
          <option value="">Furnished or unfurnished</option>
          <option value="yes">Furnished</option>
          <option value="no">Unfurnished</option>
        </NativeSelect>
        <NativeSelect name="bathroom" defaultValue={values.bathroom ?? ""} aria-label="Bathroom">
          <option value="">Any bathroom</option>
          <option value="private">Private / en-suite</option>
          <option value="shared">Shared bathroom</option>
        </NativeSelect>
      </Section>
      <div className="grid gap-1">
        <Check name="available" label="Available rooms only" />
        <Check name="verified" label="Verified landlords only" />
      </div>
      <div className="flex gap-2">
        <Button type="submit" className="flex-1">Apply filters</Button>
        <Button type="button" variant="outline" onClick={() => (window.location.href = "/search")}>Reset</Button>
      </div>
    </form>
  );
}

export function SearchFilters(props: { values: Values; towns: string[]; institutions: Inst[]; activeCount: number }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <aside className="hidden lg:block">
        <div className="sticky top-24 rounded-2xl border bg-white p-5 shadow-card">
          <h2 className="mb-4 flex items-center gap-2 font-semibold"><SlidersHorizontal className="size-4" /> Filters</h2>
          <FilterForm {...props} />
        </div>
      </aside>
      <div className="lg:hidden">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" className="w-full">
              <SlidersHorizontal /> Filters {props.activeCount > 0 && <span className="rounded-full bg-brand-green px-2 text-xs text-white">{props.activeCount}</span>}
            </Button>
          </SheetTrigger>
          <SheetContent title="Filter accommodation" side="bottom">
            <FilterForm {...props} onSubmit={() => setOpen(false)} />
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}
