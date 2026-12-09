import { asc } from "drizzle-orm";
import { CheckCircle2, AlertTriangle } from "lucide-react";
import { db } from "@/db";
import { platformCharges } from "@/db/schema";
import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { getSettings } from "@/server/settings";
import { paymentsAvailability } from "@/server/payments/provider";
import { saveChargeAction, saveGeneralSettingsAction, createChargeAction } from "@/server/actions/admin";
import { ChargeForm, GeneralSettingsForm, NewChargeForm } from "./settings-forms";
import { PAYMENT_PURPOSE_LABELS } from "@/lib/constants";

const ENV_CHECKS = [
  ["PAYMENT_PROVIDER", "lipila (production) or mock (local testing only)"],
  ["LIPILA_ENVIRONMENT", "sandbox or live"],
  ["LIPILA_BASE_URL", "API base URL from Lipila's official documentation"],
  ["LIPILA_API_KEY", "Secret key from the Lipila dashboard"],
  ["LIPILA_MOBILE_COLLECTION_PATH", "Mobile money collection endpoint path"],
  ["LIPILA_COLLECTION_STATUS_PATH", "Transaction status endpoint path"],
  ["PAYMENT_CALLBACK_SECRET", "Random secret used to sign callback URLs"],
  ["LIPILA_INTEGRATION_VERIFIED", "Set to true only after a successful sandbox end-to-end test"],
] as const;

export default async function AdminSettings() {
  const [settings, charges] = await Promise.all([getSettings(), db.select().from(platformCharges).orderBy(asc(platformCharges.createdAt))]);
  const pay = paymentsAvailability();
  return (
    <>
      <PageHeader title="Settings" description="Platform contact details, booking rules, fees and payment configuration." />
      <div className="grid gap-6">
        <section className="rounded-2xl border bg-white p-5 shadow-card">
          <h2 className="text-lg font-semibold">General</h2>
          <GeneralSettingsForm action={saveGeneralSettingsAction} initial={settings} />
        </section>

        <section id="payments" className="scroll-mt-24 rounded-2xl border bg-white p-5 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Payment gateway</h2>
            {pay.available ? <Badge variant="default"><CheckCircle2 className="size-3.5" /> Available</Badge> : <Badge variant="orange"><AlertTriangle className="size-3.5" /> Not available</Badge>}
          </div>
          <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
            <div><dt className="text-muted-foreground">Provider</dt><dd className="font-semibold capitalize">{pay.provider}</dd></div>
            <div><dt className="text-muted-foreground">Environment</dt><dd className="font-semibold capitalize">{pay.environment}</dd></div>
            <div><dt className="text-muted-foreground">Card payments</dt><dd className="font-semibold">{pay.supportsCard ? "Enabled" : "Not configured"}</dd></div>
          </dl>
          {pay.reason && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{pay.reason}</p>}
          <p className="mt-4 text-sm text-muted-foreground">Credentials are configured as server environment variables (Vercel → Project → Settings → Environment Variables), never in the database or browser. Values are not shown here.</p>
          <ul className="mt-2 grid gap-1.5 text-sm">
            {ENV_CHECKS.map(([k, desc]) => (
              <li key={k} className="flex flex-wrap items-center gap-2">
                {process.env[k] ? <CheckCircle2 className="size-4 text-brand-green" /> : <AlertTriangle className="size-4 text-amber-500" />}
                <code className="rounded bg-surface px-1.5 py-0.5 text-xs">{k}</code><span className="text-xs text-muted-foreground">{desc}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted-foreground">Webhook / callback URL to register with Lipila: <code className="rounded bg-surface px-1.5 py-0.5">{(process.env.PAYMENT_CALLBACK_BASE_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? "") + "/api/payments/lipila/callback"}</code></p>
        </section>

        <section className="rounded-2xl border bg-white p-5 shadow-card">
          <h2 className="text-lg font-semibold">Fees & charges</h2>
          <p className="mt-1 text-sm text-muted-foreground">BedSpaceZM only charges platform service fees. Rent is always paid directly to the landlord — the platform never holds rent or deposits. A charge can only be activated when online payments are available.</p>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {charges.map((c) => (
              <div key={c.id} className="rounded-xl border p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div><p className="font-semibold">{c.name}</p><p className="font-mono text-[11px] text-muted-foreground">{c.code} · {PAYMENT_PURPOSE_LABELS[c.purpose]}</p></div>
                  <Badge variant={c.isActive ? "default" : "gray"}>{c.isActive ? "Active" : "Inactive"}</Badge>
                </div>
                <ChargeForm action={saveChargeAction} charge={c} canActivate={pay.available} />
              </div>
            ))}
          </div>
          <details className="mt-5 rounded-xl border p-4">
            <summary className="cursor-pointer font-semibold">Create a custom charge</summary>
            <p className="mt-1 text-xs text-muted-foreground">Custom charges are created inactive and are reserved for future features (code is permanent).</p>
            <NewChargeForm action={createChargeAction} />
          </details>
        </section>
      </div>
    </>
  );
}
