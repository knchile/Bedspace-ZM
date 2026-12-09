"use client";
import { ActionForm, FieldError } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateAvailabilityAction } from "@/server/actions/properties";

export function AvailabilityForm({ propertyId, availableRooms, totalRooms, priceMonthly }: { propertyId: string; availableRooms: number; totalRooms: number; priceMonthly: number }) {
  return (
    <ActionForm action={updateAvailabilityAction.bind(null, propertyId)} className="grid gap-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-1.5">
          <Label htmlFor="availableRooms">Rooms available (of {totalRooms})</Label>
          <Input id="availableRooms" name="availableRooms" type="number" min={0} max={totalRooms} defaultValue={availableRooms} inputMode="numeric" />
          <FieldError name="availableRooms" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="priceMonthly">Monthly rent (K)</Label>
          <Input id="priceMonthly" name="priceMonthly" type="number" min={50} defaultValue={priceMonthly} inputMode="numeric" />
          <FieldError name="priceMonthly" />
        </div>
      </div>
      <SubmitButton className="justify-self-start">Update</SubmitButton>
    </ActionForm>
  );
}
