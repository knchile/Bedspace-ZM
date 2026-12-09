import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { verificationDocuments } from "@/db/schema";
import { getCurrentUser } from "@/server/session";
import { rateLimit } from "@/server/rate-limit";
import { DOCUMENT_TYPES, MAX_DOCUMENT_BYTES, sniffMime, storePrivateDocument } from "@/server/storage";

export const runtime = "nodejs";
const docType = z.enum(["nrc", "passport", "title_deed", "lease_agreement", "authority_letter", "utility_bill", "other"]);

export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me || me.role !== "landlord") return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const rl = await rateLimit(`docupload:${me.id}`, 20, 60 * 60);
  if (!rl.ok) return NextResponse.json({ error: "Upload limit reached. Try again later." }, { status: 429 });

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  const type = docType.safeParse(form?.get("docType"));
  if (!(file instanceof File) || !type.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  if (file.size > MAX_DOCUMENT_BYTES) return NextResponse.json({ error: "File is larger than 4 MB" }, { status: 413 });
  const buf = Buffer.from(await file.arrayBuffer());
  const mime = sniffMime(buf);
  if (!mime || !(DOCUMENT_TYPES as readonly string[]).includes(mime)) return NextResponse.json({ error: "Upload a PDF, JPG, PNG or WebP file" }, { status: 415 });

  try {
    const stored = await storePrivateDocument(buf, mime, `verification/${me.id}`);
    const [doc] = await db
      .insert(verificationDocuments)
      .values({
        ownerId: me.id,
        docType: type.data,
        storageProvider: stored.provider,
        storageKey: stored.key,
        fileName: file.name.replace(/[^\w.\- ]/g, "_").slice(0, 200) || "document",
        mimeType: mime,
        sizeBytes: buf.length,
      })
      .returning({ id: verificationDocuments.id, docType: verificationDocuments.docType, fileName: verificationDocuments.fileName });
    return NextResponse.json({ document: doc });
  } catch (err) {
    console.error("document upload failed", err);
    return NextResponse.json({ error: err instanceof Error ? err.message : "Upload failed" }, { status: 500 });
  }
}
