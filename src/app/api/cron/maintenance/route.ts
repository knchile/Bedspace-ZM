import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { expireStalePayments } from "@/server/payments/service";
import { expireOverdueBookings } from "@/server/bookings";
import { cleanupRateLimits } from "@/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Called by Vercel Cron (see vercel.json) with Authorization: Bearer $CRON_SECRET. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const given = req.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  if (!secret || given.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected))) {
    return new NextResponse("Unauthorised", { status: 401 });
  }
  const payments = await expireStalePayments();
  const bookings = await expireOverdueBookings();
  await cleanupRateLimits();
  return NextResponse.json({ ok: true, payments, bookings, at: new Date().toISOString() });
}
