"use client";
import { ActionForm, FieldError, FormMessage } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { CheckboxField } from "@/components/forms/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { CATEGORIES, CATEGORY_KEYS, PROVINCES } from "@/lib/constants";
import type { ActionState } from "@/lib/validation";

export type PropertyDefaults = {
  title?: string; description?: string; category?: string; occupancyType?: string; genderPolicy?: string; province?: string; town?: string; area?: string; address?: string | null;
  latitude?: number | null; longitude?: number | null; institutionId?: string | null; distanceKm?: number | null; priceMonthly?: number; depositAmount?: number | null;
  totalRooms?: number; availableRooms?: number; availableFrom?: string | null; furnished?: boolean; hasElectricity?: boolean; hasWater?: boolean; hasWifi?: boolean; bathroomType?: string; amenityIds?: string[];
};

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border bg-white p-5 shadow-card sm:p-6">
      <h2 className="text-lg font-semibold">{title}</h2>
      {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
      <div className="mt-5 grid gap-4">{children}</div>
    </section>
  );
}

function F({ label, name, children, hint }: { label: string; name: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={name}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      <FieldError name={name} />
    </div>
  );
}

export function PropertyForm({
  action, defaults: d = {}, institutions, amenities, submitLabel,
}: {
  action: (s: ActionState, fd: FormData) => Promise<ActionState>;
  defaults?: PropertyDefaults;
  institutions: { id: string; label: string }[];
  amenities: { id: string; name: string }[];
  submitLabel: string;
}) {
  const amen = new Set(d.amenityIds ?? []);
  return (
    <ActionForm action={action} className="grid gap-5">
      {(state) => (
        <>
          <FormMessage state={state} />
          <Section title="Basic details" description="A clear title and honest description get more enquiries.">
            <F label="Listing title" name="title" hint="e.g. Self-contained rooms 5 min walk from UNZA main gate">
              <Input id="title" name="title" defaultValue={d.title} required minLength={8} maxLength={150} />
            </F>
            <div className="grid gap-4 sm:grid-cols-3">
              <F label="Accommodation type" name="category">
                <NativeSelect id="category" name="category" defaultValue={d.category ?? "single_room"}>{CATEGORY_KEYS.map((c) => <option key={c} value={c}>{CATEGORIES[c].label}</option>)}</NativeSelect>
              </F>
              <F label="Occupancy" name="occupancyType">
                <NativeSelect id="occupancyType" name="occupancyType" defaultValue={d.occupancyType ?? "single"}><option value="single">Single</option><option value="shared">Shared</option><option value="both">Single & shared</option></NativeSelect>
              </F>
              <F label="Who can stay" name="genderPolicy">
                <NativeSelect id="genderPolicy" name="genderPolicy" defaultValue={d.genderPolicy ?? "any"}><option value="any">Mixed / anyone</option><option value="female">Female only</option><option value="male">Male only</option></NativeSelect>
              </F>
            </div>
            <F label="Description" name="description" hint="Describe the rooms, security, rules, what's included in rent and nearby transport. Minimum 40 characters.">
              <Textarea id="description" name="description" rows={7} defaultValue={d.description} required minLength={40} maxLength={5000} />
            </F>
          </Section>

          <Section title="Location" description="Students search by town and institution.">
            <div className="grid gap-4 sm:grid-cols-3">
              <F label="Province" name="province">
                <NativeSelect id="province" name="province" defaultValue={d.province ?? "Lusaka"}>{PROVINCES.map((p) => <option key={p}>{p}</option>)}</NativeSelect>
              </F>
              <F label="Town / city" name="town"><Input id="town" name="town" defaultValue={d.town} required placeholder="Lusaka" /></F>
              <F label="Area / neighbourhood" name="area"><Input id="area" name="area" defaultValue={d.area} required placeholder="e.g. Kalingalinga" /></F>
            </div>
            <F label="Street address (optional)" name="address" hint="Shown on the listing. Leave blank to share only with confirmed students."><Input id="address" name="address" defaultValue={d.address ?? ""} /></F>
            <div className="grid gap-4 sm:grid-cols-2">
              <F label="Nearest university / college" name="institutionId">
                <NativeSelect id="institutionId" name="institutionId" defaultValue={d.institutionId ?? ""}><option value="">None / not near an institution</option>{institutions.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}</NativeSelect>
              </F>
              <F label="Distance to institution (km)" name="distanceKm"><Input id="distanceKm" name="distanceKm" type="number" step="0.1" min="0" max="100" inputMode="decimal" defaultValue={d.distanceKm ?? ""} /></F>
            </div>
            <details className="rounded-xl bg-surface p-3 text-sm">
              <summary className="cursor-pointer font-medium">GPS coordinates (optional)</summary>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <F label="Latitude" name="latitude"><Input id="latitude" name="latitude" type="number" step="any" defaultValue={d.latitude ?? ""} placeholder="-15.39" /></F>
                <F label="Longitude" name="longitude"><Input id="longitude" name="longitude" type="number" step="any" defaultValue={d.longitude ?? ""} placeholder="28.32" /></F>
              </div>
            </details>
          </Section>

          <Section title="Price & availability">
            <div className="grid gap-4 sm:grid-cols-2">
              <F label="Monthly rent per room (K)" name="priceMonthly"><Input id="priceMonthly" name="priceMonthly" type="number" min="50" step="1" inputMode="numeric" defaultValue={d.priceMonthly} required /></F>
              <F label="Deposit (K, optional)" name="depositAmount" hint="Paid directly to you, not through BedSpaceZM."><Input id="depositAmount" name="depositAmount" type="number" min="0" inputMode="numeric" defaultValue={d.depositAmount ?? ""} /></F>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <F label="Total rooms / bed spaces" name="totalRooms"><Input id="totalRooms" name="totalRooms" type="number" min="1" inputMode="numeric" defaultValue={d.totalRooms ?? 1} required /></F>
              <F label="Available now" name="availableRooms"><Input id="availableRooms" name="availableRooms" type="number" min="0" inputMode="numeric" defaultValue={d.availableRooms ?? 1} required /></F>
              <F label="Available from" name="availableFrom"><Input id="availableFrom" name="availableFrom" type="date" defaultValue={d.availableFrom ?? ""} /></F>
            </div>
          </Section>

          <Section title="Facilities">
            <div className="grid gap-3 sm:grid-cols-2">
              <CheckboxField name="hasElectricity" label="Electricity available" defaultChecked={d.hasElectricity ?? true} />
              <CheckboxField name="hasWater" label="Water available" defaultChecked={d.hasWater ?? true} />
              <CheckboxField name="hasWifi" label="Wi‑Fi internet" defaultChecked={d.hasWifi ?? false} />
              <CheckboxField name="furnished" label="Furnished" defaultChecked={d.furnished ?? false} />
            </div>
            <F label="Bathroom" name="bathroomType">
              <NativeSelect id="bathroomType" name="bathroomType" defaultValue={d.bathroomType ?? "shared"}><option value="shared">Shared bathroom</option><option value="private">Private / en-suite</option></NativeSelect>
            </F>
            <fieldset>
              <legend className="mb-2 text-sm font-medium">Amenities</legend>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {amenities.map((a) => (
                  <label key={a.id} className="flex cursor-pointer items-center gap-2.5 rounded-xl border bg-white px-3 py-2.5 text-sm has-[:checked]:border-brand-green has-[:checked]:bg-brand-green-50/50">
                    <input type="checkbox" name="amenityIds" value={a.id} defaultChecked={amen.has(a.id)} className="size-4 accent-[#159447]" />{a.name}
                  </label>
                ))}
              </div>
            </fieldset>
          </Section>
          <div className="sticky bottom-3 z-10 flex justify-end rounded-2xl border bg-white/95 p-3 shadow-card-hover backdrop-blur">
            <SubmitButton size="lg" pendingText="Saving…">{submitLabel}</SubmitButton>
          </div>
        </>
      )}
    </ActionForm>
  );
}
