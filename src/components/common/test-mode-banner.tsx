import { FlaskConical } from "lucide-react";
import { paymentsAvailability } from "@/server/payments/provider";

export function PaymentModeBanner() {
  const a = paymentsAvailability();
  if (!a.available) return null;
  if (a.provider === "mock")
    return (
      <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <FlaskConical className="size-4 shrink-0" />
        <span><strong>TEST MODE:</strong> payments use a development simulator. No real money moves.</span>
      </div>
    );
  if (a.environment === "sandbox")
    return (
      <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <FlaskConical className="size-4 shrink-0" />
        <span><strong>Lipila sandbox:</strong> payments are processed in test mode.</span>
      </div>
    );
  return null;
}
