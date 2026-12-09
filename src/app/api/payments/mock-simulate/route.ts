import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { payments } from "@/db/schema";
import { getCurrentUser } from "@/server/session";
import { callbackToken, handleProviderWebhook } from "@/server/payments/service";
import { getPaymentProvider } from "@/server/payments/provider";

export const runtime = "nodejs";

/**
 * DEVELOPMENT ONLY: lets a tester decide the outcome of a TEST-MODE payment and
 * then fires a callback through the real webhook pipeline. Disabled unless the
 * mock provider is active and never available on Vercel production.
 */
export async function POST(req: Request) {
  const provider = getPaymentProvider();
  if (provider.name !== "mock" || !provider.configurationStatus().ok) return new NextResponse("Not found", { status: 404 });
  const me = await getCurrentUser();
  if (!me) return new NextResponse("Unauthorised", { status: 401 });
  const { reference, outcome } = (await req.json().catch(() => ({}))) as { reference?: string; outcome?: string };
  if (!reference || !["successful", "failed"].includes(outcome ?? "")) return NextResponse.json({ error: "Invalid" }, { status: 400 });
  const updated = await db
    .update(payments)
    .set({ metadata: sql`${payments.metadata} || ${JSON.stringify({ mockOutcome: outcome })}::jsonb` })
    .where(and(eq(payments.reference, reference), eq(payments.userId, me.id), eq(payments.provider, "mock")))
    .returning({ id: payments.id });
  if (!updated.length) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const url = new URL(`/api/payments/lipila/callback?ref=${encodeURIComponent(reference)}&token=${callbackToken(reference)}`, req.url);
  const result = await handleProviderWebhook(JSON.stringify({ referenceId: reference, status: outcome, simulated: true, at: Date.now() }), req.headers, url);
  return NextResponse.json(result);
}
