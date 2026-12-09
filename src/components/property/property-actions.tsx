"use client";
import { useState } from "react";
import Link from "next/link";
import { CalendarCheck, Flag, MessageSquareText } from "lucide-react";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Label } from "@/components/ui/label";
import { ActionForm, FieldError } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { createEnquiryAction } from "@/server/actions/enquiries";
import { requestBookingAction } from "@/server/actions/bookings";
import { reportPropertyAction } from "@/server/actions/engagement";
import { REPORT_REASONS } from "@/lib/constants";

type Viewer = "guest" | "student" | "other";

function LoginPrompt({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <Button asChild size="lg" className="w-full">
      <Link href={`/login?callbackUrl=${encodeURIComponent(`/property/${slug}`)}`}>{children}</Link>
    </Button>
  );
}

export function EnquiryButton({ propertyId, slug, viewer, title }: { propertyId: string; slug: string; viewer: Viewer; title: string }) {
  const [open, setOpen] = useState(false);
  if (viewer === "guest") return <LoginPrompt slug={slug}><MessageSquareText /> Sign in to send an enquiry</LoginPrompt>;
  if (viewer !== "student") return null;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg" variant="outline" className="w-full"><MessageSquareText /> Send enquiry</Button>
      </DialogTrigger>
      <DialogContent title="Message the landlord" description={title}>
        <ActionForm action={createEnquiryAction} className="grid gap-4" onSuccess={() => setOpen(false)}>
          <input type="hidden" name="propertyId" value={propertyId} />
          <div className="grid gap-1.5">
            <Label htmlFor="message">Your message</Label>
            <Textarea id="message" name="message" rows={5} required minLength={10} maxLength={2000} defaultValue="Hello, I'm interested in this accommodation. Is a room still available? When can I view it?" />
            <FieldError name="message" />
          </div>
          <p className="text-xs text-muted-foreground">For your safety, never pay money before viewing a property and confirming the landlord.</p>
          <SubmitButton pendingText="Sending…">Send message</SubmitButton>
        </ActionForm>
      </DialogContent>
    </Dialog>
  );
}

export function BookingButton({ propertyId, slug, viewer, available, bookingFee }: { propertyId: string; slug: string; viewer: Viewer; available: boolean; bookingFee: number | null }) {
  const [open, setOpen] = useState(false);
  if (!available) return <Button size="lg" className="w-full" disabled>Fully booked</Button>;
  if (viewer === "guest") return <LoginPrompt slug={slug}><CalendarCheck /> Sign in to request booking</LoginPrompt>;
  if (viewer !== "student") return null;
  const today = new Date().toISOString().slice(0, 10);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg" className="w-full"><CalendarCheck /> Request booking</Button>
      </DialogTrigger>
      <DialogContent title="Request a booking" description="The landlord will review your request. You'll be notified when they respond.">
        <ActionForm action={requestBookingAction} className="grid gap-4" onSuccess={() => setOpen(false)}>
          <input type="hidden" name="propertyId" value={propertyId} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="moveInDate">Move-in date</Label>
              <Input id="moveInDate" name="moveInDate" type="date" min={today} required />
              <FieldError name="moveInDate" />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="durationMonths">Duration</Label>
              <NativeSelect id="durationMonths" name="durationMonths" defaultValue="4">
                {[1, 2, 3, 4, 5, 6, 9, 10, 12].map((m) => <option key={m} value={m}>{m} month{m > 1 ? "s" : ""}{m === 4 ? " (semester)" : m === 9 ? " (academic year)" : ""}</option>)}
              </NativeSelect>
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="bmessage">Additional information (optional)</Label>
            <Textarea id="bmessage" name="message" rows={3} maxLength={1000} placeholder="e.g. I'm a first-year student at UNZA and prefer a ground-floor room." />
          </div>
          <div className="rounded-xl bg-surface p-3 text-xs text-muted-foreground">
            Sending a request is free. {bookingFee ? `If the landlord accepts, a K${bookingFee} BedSpaceZM booking fee is payable to confirm. ` : ""}Rent is arranged directly with the landlord.
          </div>
          <SubmitButton pendingText="Sending request…">Send booking request</SubmitButton>
        </ActionForm>
      </DialogContent>
    </Dialog>
  );
}

export function ReportButton({ propertyId }: { propertyId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-destructive">
        <Flag className="size-4" /> Report this listing
      </DialogTrigger>
      <DialogContent title="Report this listing" description="Help keep BedSpaceZM safe. Reports are reviewed by our team.">
        <ActionForm action={reportPropertyAction} className="grid gap-4" onSuccess={() => setOpen(false)}>
          <input type="hidden" name="propertyId" value={propertyId} />
          <div className="grid gap-1.5">
            <Label htmlFor="reason">Reason</Label>
            <NativeSelect id="reason" name="reason" required>
              {Object.entries(REPORT_REASONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </NativeSelect>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="details">Details</Label>
            <Textarea id="details" name="details" rows={4} required minLength={10} placeholder="What happened?" />
            <FieldError name="details" />
          </div>
          <SubmitButton variant="destructive" pendingText="Submitting…">Submit report</SubmitButton>
        </ActionForm>
      </DialogContent>
    </Dialog>
  );
}
