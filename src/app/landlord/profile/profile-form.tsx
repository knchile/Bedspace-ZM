"use client";
import { ActionForm, FieldError } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { updateLandlordProfile } from "@/server/actions/profile";
import { PROVINCES } from "@/lib/constants";

export function LandlordProfileForm({ d }: { d: Record<"name" | "phone" | "whatsapp" | "businessName" | "province" | "town" | "bio", string> }) {
  return (
    <ActionForm action={updateLandlordProfile} className="grid max-w-2xl gap-4 rounded-2xl border bg-white p-5 shadow-card sm:p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5"><Label htmlFor="name">Full name</Label><Input id="name" name="name" defaultValue={d.name} required /><FieldError name="name" /></div>
        <div className="grid gap-1.5"><Label htmlFor="businessName">Business / property name (optional)</Label><Input id="businessName" name="businessName" defaultValue={d.businessName} /></div>
        <div className="grid gap-1.5"><Label htmlFor="phone">Phone (for calls)</Label><Input id="phone" name="phone" type="tel" defaultValue={d.phone} required /><FieldError name="phone" /></div>
        <div className="grid gap-1.5"><Label htmlFor="whatsapp">WhatsApp number</Label><Input id="whatsapp" name="whatsapp" type="tel" defaultValue={d.whatsapp} /><FieldError name="whatsapp" /></div>
        <div className="grid gap-1.5"><Label htmlFor="province">Province</Label><NativeSelect id="province" name="province" defaultValue={d.province}><option value="">—</option>{PROVINCES.map((p) => <option key={p}>{p}</option>)}</NativeSelect></div>
        <div className="grid gap-1.5"><Label htmlFor="town">Town</Label><Input id="town" name="town" defaultValue={d.town} /></div>
      </div>
      <div className="grid gap-1.5"><Label htmlFor="bio">About you</Label><Textarea id="bio" name="bio" rows={4} defaultValue={d.bio} maxLength={1000} /></div>
      <p className="text-xs text-muted-foreground">Your phone and WhatsApp are shown only to signed-in students.</p>
      <SubmitButton className="justify-self-start">Save profile</SubmitButton>
    </ActionForm>
  );
}
