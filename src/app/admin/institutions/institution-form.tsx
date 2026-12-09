"use client";
import { ActionForm, FieldError } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { CheckboxField } from "@/components/forms/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { PROVINCES } from "@/lib/constants";
import type { ActionState } from "@/lib/validation";

type Inst = { name: string; shortName: string | null; type: "university" | "college" | "other"; province: string; town: string; latitude: number | null; longitude: number | null; website: string | null; isActive: boolean };

export function InstitutionForm({ action, initial }: { action: (s: ActionState, fd: FormData) => Promise<ActionState>; initial?: Inst }) {
  const f = (name: string, label: string, props: React.ComponentProps<typeof Input> = {}) => (
    <div className="grid gap-1.5"><Label htmlFor={name}>{label}</Label><Input id={name} name={name} {...props} /><FieldError name={name} /></div>
  );
  return (
    <ActionForm action={action} className="grid max-w-2xl gap-4 rounded-2xl border bg-white p-5 shadow-card">
      {f("name", "Full name *", { defaultValue: initial?.name, required: true })}
      <div className="grid gap-4 sm:grid-cols-2">
        {f("shortName", "Short name (e.g. UNZA)", { defaultValue: initial?.shortName ?? "" })}
        <div className="grid gap-1.5"><Label htmlFor="type">Type</Label><NativeSelect id="type" name="type" defaultValue={initial?.type ?? "university"}><option value="university">University</option><option value="college">College</option><option value="other">Other</option></NativeSelect></div>
        <div className="grid gap-1.5"><Label htmlFor="province">Province</Label><NativeSelect id="province" name="province" defaultValue={initial?.province ?? "Lusaka"}>{PROVINCES.map((p) => <option key={p}>{p}</option>)}</NativeSelect><FieldError name="province" /></div>
        {f("town", "Town *", { defaultValue: initial?.town, required: true })}
        {f("latitude", "Latitude", { defaultValue: initial?.latitude ?? "", inputMode: "decimal", placeholder: "-15.3925" })}
        {f("longitude", "Longitude", { defaultValue: initial?.longitude ?? "", inputMode: "decimal", placeholder: "28.3228" })}
      </div>
      {f("website", "Website", { defaultValue: initial?.website ?? "", type: "url", placeholder: "https://" })}
      <CheckboxField name="isActive" label="Active" description="Inactive institutions are hidden from search filters and forms." defaultChecked={initial?.isActive ?? true} />
      <SubmitButton className="justify-self-start">Save institution</SubmitButton>
    </ActionForm>
  );
}
