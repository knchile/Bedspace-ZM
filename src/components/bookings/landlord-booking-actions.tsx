"use client";
import { useState } from "react";
import { Check, X } from "lucide-react";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ActionForm } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { ActionButton } from "@/components/forms/action-button";
import { acceptBookingAction, cancelBookingAction, rejectBookingAction } from "@/server/actions/bookings";

export function LandlordBookingActions({ bookingId, status, roomsLeft }: { bookingId: string; status: string; roomsLeft: number }) {
  const [open, setOpen] = useState<"accept" | "reject" | null>(null);
  return (
    <div className="flex flex-wrap gap-2">
      {status === "pending" && (
        <Dialog open={open === "accept"} onOpenChange={(o) => setOpen(o ? "accept" : null)}>
          <DialogTrigger asChild><Button size="sm" disabled={roomsLeft < 1} title={roomsLeft < 1 ? "No rooms available" : undefined}><Check /> Accept</Button></DialogTrigger>
          <DialogContent title="Accept booking request" description="One room will be reserved for this student while they confirm.">
            <ActionForm action={acceptBookingAction.bind(null, bookingId)} className="grid gap-4" onSuccess={() => setOpen(null)}>
              <div className="grid gap-1.5"><Label htmlFor="note-a">Message to student (optional)</Label><Textarea id="note-a" name="note" rows={3} placeholder="e.g. Please come for a viewing on Saturday at 10am." /></div>
              <SubmitButton pendingText="Accepting…">Accept & reserve room</SubmitButton>
            </ActionForm>
          </DialogContent>
        </Dialog>
      )}
      {(status === "pending" || status === "accepted") && (
        <Dialog open={open === "reject"} onOpenChange={(o) => setOpen(o ? "reject" : null)}>
          <DialogTrigger asChild><Button size="sm" variant="outline"><X /> Reject</Button></DialogTrigger>
          <DialogContent title="Reject booking request">
            <ActionForm action={rejectBookingAction.bind(null, bookingId)} className="grid gap-4" onSuccess={() => setOpen(null)}>
              <div className="grid gap-1.5"><Label htmlFor="note-r">Reason (shared with student)</Label><Textarea id="note-r" name="note" rows={3} placeholder="e.g. Sorry, the room has been taken." /></div>
              <SubmitButton variant="destructive" pendingText="Rejecting…">Reject request</SubmitButton>
            </ActionForm>
          </DialogContent>
        </Dialog>
      )}
      {status === "awaiting_payment" && <ActionButton size="sm" variant="outline" action={cancelBookingAction.bind(null, bookingId)} confirm="Cancel this booking and release the room?">Cancel</ActionButton>}
    </div>
  );
}
