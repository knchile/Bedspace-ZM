import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { properties, propertyImages } from "@/db/schema";
import { getCurrentUser } from "@/server/session";
import { rateLimit } from "@/server/rate-limit";
import { IMAGE_TYPES, MAX_IMAGE_BYTES, sniffMime, storePublicImage } from "@/server/storage";

export const runtime = "nodejs";
const MAX_IMAGES = 20;

export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me || me.role !== "landlord") return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const rl = await rateLimit(`upload:${me.id}`, 60, 60 * 60);
  if (!rl.ok) return NextResponse.json({ error: "Upload limit reached. Try again later." }, { status: 429 });

  const form = await req.formData().catch(() => null);
  const propertyId = form?.get("propertyId");
  const file = form?.get("file");
  if (!z.uuid().safeParse(propertyId).success || !(file instanceof File)) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const [p] = await db.select({ id: properties.id }).from(properties).where(and(eq(properties.id, String(propertyId)), eq(properties.landlordId, me.id))).limit(1);
  if (!p) return NextResponse.json({ error: "Property not found" }, { status: 404 });

  if (file.size > MAX_IMAGE_BYTES) return NextResponse.json({ error: "Image is larger than 4 MB" }, { status: 413 });
  const buf = Buffer.from(await file.arrayBuffer());
  const mime = sniffMime(buf);
  if (!mime || !(IMAGE_TYPES as readonly string[]).includes(mime)) return NextResponse.json({ error: "Only JPG, PNG or WebP images are allowed" }, { status: 415 });

  const [{ n }] = (await db.select({ n: sql<number>`count(*)::int` }).from(propertyImages).where(eq(propertyImages.propertyId, p.id))) as [{ n: number }];
  if (n >= MAX_IMAGES) return NextResponse.json({ error: `A listing can have up to ${MAX_IMAGES} photos` }, { status: 400 });

  try {
    const stored = await storePublicImage(buf, mime, `properties/${p.id}`);
    const [img] = await db
      .insert(propertyImages)
      .values({ propertyId: p.id, url: stored.url!, storageProvider: stored.provider, storageKey: stored.key, width: stored.width ?? null, height: stored.height ?? null, sortOrder: n })
      .returning();
    return NextResponse.json({ image: img });
  } catch (err) {
    console.error("image upload failed", err);
    return NextResponse.json({ error: err instanceof Error ? err.message : "Upload failed" }, { status: 500 });
  }
}
