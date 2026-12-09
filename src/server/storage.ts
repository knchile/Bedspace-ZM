import "server-only";
import { v2 as cloudinary } from "cloudinary";
import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

/**
 * Storage abstraction.
 *  - Production: Cloudinary. Property photos are public ("upload" type);
 *    identity/ownership documents use the "authenticated" type, so they can only
 *    be fetched through short-lived signed URLs issued by /api/files/[id].
 *  - Local development without Cloudinary credentials: files are written to
 *    ./storage (documents, never web-served) and ./public/uploads (photos).
 */

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const DOCUMENT_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"] as const;
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
export const MAX_DOCUMENT_BYTES = 4 * 1024 * 1024;

export function cloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET,
  );
}

function storageProvider(): "cloudinary" | "local" {
  if (cloudinaryConfigured()) return "cloudinary";
  if (process.env.VERCEL || process.env.NODE_ENV === "production") {
    if (process.env.ALLOW_LOCAL_STORAGE !== "true") {
      throw new Error("File storage is not configured. Set the CLOUDINARY_* environment variables.");
    }
  }
  return "local";
}

function configureCloudinary() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

/** Verify the real file type from its magic bytes (don't trust the browser's MIME type). */
export function sniffMime(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  if (buf.subarray(0, 5).toString("ascii") === "%PDF-") return "application/pdf";
  return null;
}

export type StoredFile = {
  provider: "cloudinary" | "local";
  key: string;
  url: string | null;
  width?: number;
  height?: number;
};

const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

export async function storePublicImage(buf: Buffer, mime: string, folder: string): Promise<StoredFile> {
  const provider = storageProvider();
  if (provider === "cloudinary") {
    configureCloudinary();
    const res = await new Promise<{ public_id: string; secure_url: string; width: number; height: number }>(
      (resolve, reject) => {
        cloudinary.uploader
          .upload_stream(
            {
              folder: `bedspacezm/${folder}`,
              resource_type: "image",
              type: "upload",
              transformation: [{ width: 1920, height: 1920, crop: "limit", quality: "auto" }],
            },
            (err, result) => (err || !result ? reject(err ?? new Error("Upload failed")) : resolve(result as never)),
          )
          .end(buf);
      },
    );
    return { provider, key: res.public_id, url: res.secure_url, width: res.width, height: res.height };
  }
  const name = `${crypto.randomUUID()}.${EXT[mime] ?? "bin"}`;
  const dir = path.join(process.cwd(), "public", "uploads", folder);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, name), buf);
  return { provider, key: `${folder}/${name}`, url: `/uploads/${folder}/${name}` };
}

export async function storePrivateDocument(buf: Buffer, mime: string, folder: string): Promise<StoredFile> {
  const provider = storageProvider();
  if (provider === "cloudinary") {
    configureCloudinary();
    const res = await new Promise<{ public_id: string; resource_type: string; format?: string }>((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          {
            folder: `bedspacezm-private/${folder}`,
            resource_type: mime === "application/pdf" ? "image" : "image",
            type: "authenticated",
          },
          (err, result) => (err || !result ? reject(err ?? new Error("Upload failed")) : resolve(result as never)),
        )
        .end(buf);
    });
    return { provider, key: `${res.public_id}|${res.format ?? EXT[mime]}`, url: null };
  }
  const name = `${crypto.randomUUID()}.${EXT[mime] ?? "bin"}`;
  const dir = path.join(process.cwd(), "storage", folder);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, name), buf);
  return { provider, key: `${folder}/${name}`, url: null };
}

/** For Cloudinary private docs: a signed URL valid for 5 minutes. */
export function signedDocumentUrl(key: string): string {
  configureCloudinary();
  const [publicId, format] = key.split("|");
  return cloudinary.utils.private_download_url(publicId!, format ?? "jpg", {
    type: "authenticated",
    resource_type: "image",
    expires_at: Math.floor(Date.now() / 1000) + 300,
  });
}

export async function readLocalDocument(key: string): Promise<Buffer> {
  const base = path.join(process.cwd(), "storage");
  const full = path.resolve(base, key);
  if (!full.startsWith(base + path.sep)) throw new Error("Invalid path");
  return fs.readFile(full);
}

export async function deleteStoredImage(provider: string, key: string) {
  try {
    if (provider === "cloudinary" && cloudinaryConfigured()) {
      configureCloudinary();
      await cloudinary.uploader.destroy(key, { resource_type: "image" });
    } else if (provider === "local") {
      const base = path.join(process.cwd(), "public", "uploads");
      const full = path.resolve(base, key);
      if (full.startsWith(base + path.sep)) await fs.unlink(full).catch(() => undefined);
    }
  } catch (err) {
    console.error("Failed to delete stored image", err);
  }
}
