"use client";
import { ActionForm, FieldError } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { changePasswordAction } from "@/server/actions/auth";

export function PasswordForm() {
  return (
    <ActionForm action={changePasswordAction} resetOnSuccess className="mt-4 grid gap-4">
      <div className="grid gap-1.5"><Label htmlFor="currentPassword">Current password</Label><Input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required /><FieldError name="currentPassword" /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5"><Label htmlFor="newPassword">New password</Label><Input id="newPassword" name="newPassword" type="password" autoComplete="new-password" required /><FieldError name="newPassword" /></div>
        <div className="grid gap-1.5"><Label htmlFor="confirmPassword">Confirm new password</Label><Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required /><FieldError name="confirmPassword" /></div>
      </div>
      <SubmitButton className="justify-self-start">Update password</SubmitButton>
    </ActionForm>
  );
}
