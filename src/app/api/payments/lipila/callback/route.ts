import { NextResponse } from "next/server";
import { handleProviderWebhook } from "@/server/payments/service";
import { rateLimit } from "@/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Lipila payment callback.
 * The payload is stored (idempotently) and then IGNORED as a source of truth:
 * we re-query Lipila's status endpoint server-side before changing anything.
 */
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rl = await rateLimit(`webhook:${ip}`, 300, 60);
  if (!rl.ok) return NextResponse.json({ error: "rate limited" }, { status: 429 });
  const raw = await req.text();
  if (raw.length > 64_000) return NextResponse.json({ error: "payload too large" }, { status: 413 });
  try {
    const result = await handleProviderWebhook(raw, req.headers, new URL(req.url));
    // Always 200 for accepted/duplicate so the provider doesn't retry forever; 400 for rejected.
    return NextResponse.json({ received: true, status: result.status }, { status: result.status === "rejected" ? 400 : 200 });
  } catch (err) {
    console.error("webhook processing error", err);
    return NextResponse.json({ error: "processing error" }, { status: 500 }); // provider may retry
  }
}
