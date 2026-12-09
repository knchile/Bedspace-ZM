"use client";
import { useState } from "react";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ActionForm } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import type { ActionState } from "@/lib/validation";

/** Button → dialog with a note/reason field → server action. Used for moderation decisions. */
export function NoteAction({
  action, label, title, description, noteLabel = "Reason", required = false, variant = "default", size = "sm", extra,
}: {
  action: (s: ActionState, fd: FormData) => Promise<ActionState>;
  label: string; title: string; description?: string; noteLabel?: string; required?: boolean;
  variant?: ButtonProps["variant"]; size?: ButtonProps["size"]; extra?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button variant={variant} size={size}>{label}</Button></DialogTrigger>
      <DialogContent title={title} description={description}>
        <ActionForm action={action} className="grid gap-4" onSuccess={() => setOpen(false)}>
          {extra}
          <div className="grid gap-1.5">
            <Label htmlFor="note">{noteLabel}{required && " *"}</Label>
            <Textarea id="note" name="note" rows={3} required={required} minLength={required ? 5 : undefined} />
          </div>
          <SubmitButton variant={variant === "outline" ? "default" : variant}>{label}</SubmitButton>
        </ActionForm>
      </DialogContent>
    </Dialog>
  );
}
