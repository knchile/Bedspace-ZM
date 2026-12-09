"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, FlaskConical, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { ActionForm, FieldError } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { ActionButton } from "@/components/forms/action-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { payWithCardAction, payWithMobileMoneyAction, refreshPaymentStatusAction } from "@/server/actions/payments";

export function PayForm({ reference, defaultPhone, card, retry }: { reference: string; defaultPhone: string; card: boolean; retry: boolean }) {
  return (
    <div className="mt-6 grid gap-4">
      <ActionForm action={payWithMobileMoneyAction} className="grid gap-3 rounded-2xl border p-4">
        <p className="flex items-center gap-2 font-semibold"><Smartphone className="size-5 text-brand-green" /> Pay with mobile money</p>
        <p className="text-xs text-muted-foreground">Airtel Money, MTN MoMo or Zamtel Kwacha. You&apos;ll receive a prompt to enter your PIN.</p>
        <input type="hidden" name="reference" value={reference} />
        <div className="grid gap-1.5">
          <Label htmlFor="phone">Mobile money number</Label>
          <Input id="phone" name="phone" type="tel" inputMode="tel" defaultValue={defaultPhone} placeholder="097 123 4567" required />
          <FieldError name="phone" />
        </div>
        <SubmitButton size="lg" pendingText="Sending prompt…">{retry ? "Try again" : "Pay now"}</SubmitButton>
      </ActionForm>
      {card && (
        <ActionButton action={payWithCardAction.bind(null, reference)} variant="outline" size="lg"><CreditCard /> Pay with card (Visa / Mastercard)</ActionButton>
      )}
    </div>
  );
}

/** Polls the server, which verifies with the provider. The browser never decides the outcome. */
export function StatusPoller({ reference }: { reference: string }) {
  const router = useRouter();
  const [tries, setTries] = useState(0);
  const stopped = useRef(false);
  useEffect(() => {
    if (tries > 60) return;
    const t = setTimeout(async () => {
      if (stopped.current) return;
      const r = await refreshPaymentStatusAction(reference);
      if (r.status && r.status !== "processing") {
        stopped.current = true;
        if (r.status === "successful") toast.success("Payment confirmed!");
        router.refresh();
      } else setTries((n) => n + 1);
    }, tries < 6 ? 4000 : 8000);
    return () => clearTimeout(t);
  }, [tries, reference, router]);
  return <p className="mt-3 text-xs text-muted-foreground">{tries > 60 ? "Still waiting. You can leave this page; we'll notify you when the payment is confirmed." : "Checking status…"}</p>;
}

export function MockControls({ reference }: { reference: string }) {
  const router = useRouter();
  const simulate = async (outcome: "successful" | "failed") => {
    const res = await fetch("/api/payments/mock-simulate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reference, outcome }) });
    if (!res.ok) toast.error("Simulation failed");
    router.refresh();
  };
  return (
    <div className="mt-4 rounded-xl border border-dashed border-amber-400 bg-amber-50 p-3 text-left">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-900"><FlaskConical className="size-4" /> TEST MODE – simulate the provider callback</p>
      <div className="mt-2 flex gap-2">
        <Button size="sm" onClick={() => simulate("successful")}>Simulate success</Button>
        <Button size="sm" variant="destructive" onClick={() => simulate("failed")}>Simulate failure</Button>
      </div>
    </div>
  );
}
