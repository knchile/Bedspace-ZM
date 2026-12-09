"use client";
import { SendHorizontal } from "lucide-react";
import { ActionForm, FieldError } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { replyEnquiryAction } from "@/server/actions/enquiries";

export function ReplyForm({ enquiryId }: { enquiryId: string }) {
  return (
    <ActionForm action={replyEnquiryAction} resetOnSuccess className="flex items-end gap-2 border-t p-3">
      <input type="hidden" name="enquiryId" value={enquiryId} />
      <div className="flex-1">
        <Textarea name="body" rows={2} required placeholder="Type your message…" className="min-h-12" maxLength={2000} />
        <FieldError name="body" />
      </div>
      <SubmitButton size="icon" aria-label="Send"><SendHorizontal /></SubmitButton>
    </ActionForm>
  );
}
