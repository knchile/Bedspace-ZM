"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteImageAction, makeCoverImageAction } from "@/server/actions/properties";

/** Resize & compress on the phone before uploading — saves students' and landlords' data. */
async function compress(file: File, max = 1600, quality = 0.82): Promise<Blob> {
  if (!file.type.startsWith("image/")) return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", quality));
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}

export function PhotoManager({ propertyId, images }: { propertyId: string; images: { id: string; url: string }[] }) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const router = useRouter();

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = Array.from(files).slice(0, 20);
    let ok = 0;
    for (const [i, f] of list.entries()) {
      setProgress(`Uploading ${i + 1} of ${list.length}…`);
      const blob = await compress(f);
      const fd = new FormData();
      fd.append("propertyId", propertyId);
      fd.append("file", blob, f.name.replace(/\.\w+$/, ".jpg"));
      const res = await fetch("/api/uploads/property-image", { method: "POST", body: fd });
      if (res.ok) ok++;
      else toast.error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? `Could not upload ${f.name}`);
    }
    setProgress(null);
    if (input.current) input.current.value = "";
    if (ok) toast.success(`${ok} photo${ok > 1 ? "s" : ""} uploaded`);
    router.refresh();
  };

  const run = async (id: string, fn: () => Promise<{ ok?: boolean; message?: string }>) => {
    setBusy(id);
    const r = await fn();
    setBusy(null);
    if (r.ok) toast.success(r.message ?? "Done");
    else toast.error(r.message ?? "Failed");
    router.refresh();
  };

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {images.map((img, i) => (
          <div key={img.id} className="group relative aspect-[4/3] overflow-hidden rounded-xl border bg-surface">
            <Image src={img.url} alt={`Photo ${i + 1}`} fill className="object-cover" sizes="25vw" unoptimized={img.url.startsWith("/uploads/")} />
            {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-brand-green px-2 py-0.5 text-[11px] font-bold text-white">Cover</span>}
            <div className="absolute inset-x-2 bottom-2 flex justify-end gap-1.5">
              {i !== 0 && (
                <button type="button" disabled={!!busy} onClick={() => run(img.id, () => makeCoverImageAction(img.id))} className="rounded-lg bg-white/95 p-2 shadow" aria-label="Make cover photo"><Star className="size-4" /></button>
              )}
              <button type="button" disabled={!!busy} onClick={() => confirm("Remove this photo?") && run(img.id, () => deleteImageAction(img.id))} className="rounded-lg bg-white/95 p-2 text-destructive shadow" aria-label="Delete photo">
                {busy === img.id ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
              </button>
            </div>
          </div>
        ))}
        <button type="button" disabled={!!progress} onClick={() => input.current?.click()} className="flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-brand-green/40 bg-brand-green-50/40 text-sm font-semibold text-brand-green hover:bg-brand-green-50">
          {progress ? <><Loader2 className="size-6 animate-spin" />{progress}</> : <><ImagePlus className="size-7" />Add photos</>}
        </button>
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => upload(e.target.files)} />
      <p className="mt-3 text-xs text-muted-foreground">JPG, PNG or WebP, up to 20 photos. Photos are compressed automatically. Show the room, bathroom, kitchen and outside of the building.</p>
    </div>
  );
}
