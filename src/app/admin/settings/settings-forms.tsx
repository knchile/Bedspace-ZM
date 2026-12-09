"use client";
import { ActionForm, FieldError } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { CheckboxField } from "@/components/forms/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import type { ActionState } from "@/lib/validation";

type Act = (s: ActionState, fd: FormData) => Promise<ActionState>;

function F({ name, label, ...props }: { name: string; label: string } & React.ComponentProps<typeof Input>) {
  return <div className="grid gap-1.5"><Label htmlFor={name}>{label}</Label><Input id={name} name={name} {...props} /><FieldError name={name} /></div>;
}

export function GeneralSettingsForm({ action, initial }: { action: Act; initial: { contactEmail: string; contactPhone: string; whatsappNumber: string; paymentWindowHours: number; requireListingReview: boolean } }) {
  return (
    <ActionForm action={action} className="mt-4 grid gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <F name="contactEmail" label="Support email" type="email" defaultValue={initial.contactEmail} required />
        <F name="contactPhone" label="Support phone" defaultValue={initial.contactPhone} required />
        <F name="whatsappNumber" label="Support WhatsApp" defaultValue={initial.whatsappNumber} required />
      </div>
      <div className="max-w-xs"><F name="paymentWindowHours" label="Booking payment window (hours)" type="number" min={1} max={168} defaultValue={initial.paymentWindowHours} /></div>
      <CheckboxField name="requireListingReview" label="Require admin review for new and edited listings" description="Recommended. Listings go live only after a moderator approves them." defaultChecked={initial.requireListingReview} />
      <SubmitButton className="justify-self-start">Save settings</SubmitButton>
    </ActionForm>
  );
}

export function ChargeForm({ action, charge, canActivate }: { action: Act; charge: { id: string; name: string; description: string | null; amount: number; durationDays: number | null; isActive: boolean; purpose: string }; canActivate: boolean }) {
  return (
    <ActionForm action={action} className="grid gap-3">
      <input type="hidden" name="id" value={charge.id} />
      <F name="name" label="Name" defaultValue={charge.name} required />
      <div className="grid gap-1.5"><Label htmlFor={`d-${charge.id}`}>Description</Label><Textarea id={`d-${charge.id}`} name="description" rows={2} defaultValue={charge.description ?? ""} /></div>
      <div className="grid grid-cols-2 gap-3">
        <F name="amount" label="Amount (ZMW)" type="number" min={0} step="0.01" defaultValue={charge.amount} />
        {charge.purpose === "featured_listing" && <F name="durationDays" label="Duration (days)" type="number" min={1} max={365} defaultValue={charge.durationDays ?? 30} />}
      </div>
      <CheckboxField name="isActive" label="Active" description={canActivate ? "Users will be asked to pay this fee." : "Payments are not configured — cannot activate yet."} defaultChecked={charge.isActive} />
      <SubmitButton size="sm" variant="outline" className="justify-self-start">Save</SubmitButton>
    </ActionForm>
  );
}

export function NewChargeForm({ action }: { action: Act }) {
  return (
    <ActionForm action={action} className="mt-3 grid gap-3 sm:grid-cols-2">
      <F name="code" label="Code" placeholder="e.g. priority_support" required />
      <F name="name" label="Name" required />
      <F name="amount" label="Amount (ZMW)" type="number" min={1} step="0.01" required />
      <F name="description" label="Description" />
      <SubmitButton size="sm" className="justify-self-start">Create charge</SubmitButton>
    </ActionForm>
  );
}
