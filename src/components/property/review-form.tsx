"use client";
import { useState } from "react";
import { Star } from "lucide-react";
import { ActionForm, FieldError } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { submitReviewAction } from "@/server/actions/engagement";

export function ReviewForm({ propertyId }: { propertyId: string }) {
  const [rating, setRating] = useState(5);
  return (
    <ActionForm action={submitReviewAction} className="mt-5 grid gap-3 rounded-2xl border bg-white p-4">
      <p className="text-sm font-semibold">Rate your stay</p>
      <input type="hidden" name="propertyId" value={propertyId} />
      <input type="hidden" name="rating" value={rating} />
      <div className="flex gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button type="button" key={n} onClick={() => setRating(n)} aria-label={`${n} star${n > 1 ? "s" : ""}`} aria-checked={rating === n} role="radio">
            <Star className={`size-7 ${n <= rating ? "fill-brand-orange text-brand-orange" : "text-border"}`} />
          </button>
        ))}
      </div>
      <Textarea name="comment" rows={3} placeholder="Share your experience with other students" required minLength={10} />
      <FieldError name="comment" />
      <SubmitButton className="justify-self-start">Submit review</SubmitButton>
    </ActionForm>
  );
}
