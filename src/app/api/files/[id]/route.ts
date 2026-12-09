import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { verificationDocuments } from "@/db/schema";
import { getCurrentUser } from "@/server/session";
import { audit } from "@/server/audit";
import { readLocalDocument, signedDocumentUrl } from "@/server/storage";

export const runtime = "nodejs";

/** Private documents: only the owner or an administrator. Every admin access is audit-logged. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return new NextResponse("Not found", { status: 404 });
  const me = await getCurrentUser();
  if (!me) return new NextResponse("Unauthorised", { status: 401 });
  const [doc] = await db.select().from(verificationDocuments).where(eq(verificationDocuments.id, id)).limit(1);
  if (!doc || (doc.ownerId !== me.id && me.role !== "admin")) return new NextResponse("Not found", { status: 404 });
  if (me.role === "admin") await audit({ actorId: me.id, action: "document.view", entityType: "verification_document", entityId: doc.id, details: { ownerId: doc.ownerId } });

  const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex", "X-Content-Type-Options": "nosniff" };
  if (doc.storageProvider === "cloudinary") {
    return NextResponse.redirect(signedDocumentUrl(doc.storageKey), { status: 302, headers });
  }
  const buf = await readLocalDocument(doc.storageKey);
  return new NextResponse(new Uint8Array(buf), {
    headers: { ...headers, "Content-Type": doc.mimeType, "Content-Disposition": `inline; filename="${doc.fileName.replace(/"/g, "")}"` },
  });
}
