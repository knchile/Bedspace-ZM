import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { ArrowLeft } from "lucide-react";
import { db } from "@/db";
import { paymentEvents, payments, paymentWebhookEvents, users } from "@/db/schema";
import { PageHeader } from "@/components/common/page-header";
import { PaymentStatusBadge } from "@/components/common/status-badge";
import { ActionButton } from "@/components/forms/action-button";
import { NoteAction } from "@/components/admin/note-action";
import { NativeSelect } from "@/components/ui/native-select";
import { Label } from "@/components/ui/label";
import { adminRecheckPaymentAction, adminResolvePaymentAction } from "@/server/actions/admin";
import { PAYMENT_PURPOSE_LABELS } from "@/lib/constants";
import { formatDate, formatKwacha } from "@/lib/utils";

export default async function AdminPayment({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [row] = await db.select({ p: payments, u: users }).from(payments).innerJoin(users, eq(users.id, payments.userId)).where(eq(payments.id, id));
  if (!row) notFound();
  const { p, u } = row;
  const [events, hooks] = await Promise.all([
    db.select().from(paymentEvents).where(eq(paymentEvents.paymentId, p.id)).orderBy(asc(paymentEvents.createdAt)),
    db.select().from(paymentWebhookEvents).where(eq(paymentWebhookEvents.paymentReference, p.reference)).orderBy(desc(paymentWebhookEvents.receivedAt)),
  ]);
  const open = p.status === "pending" || p.status === "processing";
  const meta = p.metadata as Record<string, unknown>;
  return (
    <>
      <Link href="/admin/payments" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Payments</Link>
      <PageHeader title={p.reference} description={p.description} actions={<PaymentStatusBadge status={p.status} />} />
      {Boolean(meta.needsReview) && <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"><strong>Needs review:</strong> {String(meta.reason ?? "")}. A refund may be required — process it in the Lipila merchant dashboard.</div>}
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="grid gap-5">
          <section className="rounded-2xl border bg-white p-5 shadow-card">
            <dl className="grid gap-3 text-sm sm:grid-cols-3">
              <div><dt className="text-muted-foreground">Amount</dt><dd className="font-semibold">{formatKwacha(p.amount, { decimals: true })} {p.currency}</dd></div>
              <div><dt className="text-muted-foreground">Purpose</dt><dd className="font-semibold">{PAYMENT_PURPOSE_LABELS[p.purpose]}</dd></div>
              <div><dt className="text-muted-foreground">Provider / env</dt><dd className="font-semibold">{p.provider} / {p.environment}</dd></div>
              <div><dt className="text-muted-foreground">Payer</dt><dd className="font-semibold">{u.name}<br /><span className="font-normal text-muted-foreground">{u.email}</span></dd></div>
              <div><dt className="text-muted-foreground">Method / phone</dt><dd className="font-semibold">{p.method ?? "—"} {p.payerPhone ? `· +${p.payerPhone}` : ""}</dd></div>
              <div><dt className="text-muted-foreground">Provider transaction</dt><dd className="font-mono text-xs">{p.providerTransactionId ?? "—"}</dd></div>
              <div><dt className="text-muted-foreground">Created</dt><dd>{formatDate(p.createdAt, true)}</dd></div>
              <div><dt className="text-muted-foreground">Verified</dt><dd>{formatDate(p.verifiedAt, true)}</dd></div>
              <div><dt className="text-muted-foreground">Service activated</dt><dd>{formatDate(p.serviceActivatedAt, true)}</dd></div>
              {p.failureReason && <div className="sm:col-span-3"><dt className="text-muted-foreground">Failure reason</dt><dd>{p.failureReason}</dd></div>}
            </dl>
          </section>
          <section className="rounded-2xl border bg-white p-5 shadow-card">
            <h2 className="font-semibold">Transaction log</h2>
            <ol className="mt-3 grid gap-2 text-sm">
              {events.map((e) => (
                <li key={e.id} className="rounded-xl bg-surface p-3">
                  <div className="flex flex-wrap justify-between gap-2"><span className="font-semibold">{e.type}{e.fromStatus || e.toStatus ? ` (${e.fromStatus ?? "—"} → ${e.toStatus ?? "—"})` : ""}</span><span className="text-xs text-muted-foreground">{formatDate(e.createdAt, true)}</span></div>
                  {Object.keys(e.data).length > 0 && <pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap break-all text-[11px] text-muted-foreground">{JSON.stringify(e.data, null, 1)}</pre>}
                </li>
              ))}
            </ol>
          </section>
          <section className="rounded-2xl border bg-white p-5 shadow-card">
            <h2 className="font-semibold">Webhook deliveries ({hooks.length})</h2>
            <ul className="mt-3 grid gap-2 text-sm">
              {hooks.map((h) => (
                <li key={h.id} className="rounded-xl bg-surface p-3">
                  <div className="flex justify-between gap-2"><span>{h.processed ? "Processed" : "Unprocessed"}{h.error ? ` · ${h.error}` : ""}</span><span className="text-xs text-muted-foreground">{formatDate(h.receivedAt, true)}</span></div>
                  <pre className="mt-1 max-h-32 overflow-auto whitespace-pre-wrap break-all text-[11px] text-muted-foreground">{JSON.stringify(h.payload)}</pre>
                </li>
              ))}
              {!hooks.length && <li className="text-muted-foreground">No callbacks received.</li>}
            </ul>
          </section>
        </div>
        <aside className="grid content-start gap-4">
          <div className="rounded-2xl border bg-white p-5 shadow-card">
            <h2 className="font-semibold">Reconciliation</h2>
            <p className="mt-1 text-xs text-muted-foreground">Re-query the provider&apos;s status endpoint. This is the preferred way to resolve a payment.</p>
            <ActionButton action={adminRecheckPaymentAction.bind(null, p.reference)} className="mt-3 w-full" variant="blue" disabled={!open}>Re-check with provider</ActionButton>
          </div>
          <div className="rounded-2xl border bg-white p-5 shadow-card">
            <h2 className="font-semibold">Manual resolution</h2>
            <p className="mt-1 text-xs text-muted-foreground">Only after confirming the transaction in the Lipila merchant dashboard. Every action is audit-logged.</p>
            <div className="mt-3">
              <NoteAction
                action={adminResolvePaymentAction.bind(null, p.id)}
                label="Resolve manually"
                variant="outline"
                title="Manual payment resolution"
                description="Record what you verified in the Lipila dashboard."
                noteLabel="Reconciliation note (e.g. Lipila transaction ID, date verified)"
                required
                extra={
                  <>
                    <div className="grid gap-1.5"><Label htmlFor="action">Action</Label><NativeSelect id="action" name="action"><option value="mark_failed">Mark as failed</option><option value="mark_cancelled">Mark as cancelled</option><option value="mark_successful">Mark as successful (verified in Lipila dashboard)</option></NativeSelect></div>
                    <label className="flex items-start gap-2 text-xs"><input type="checkbox" name="confirm" className="mt-0.5 accent-[#159447]" /> I confirmed this payment&apos;s outcome in the Lipila merchant dashboard (required to mark successful).</label>
                  </>
                }
              />
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
