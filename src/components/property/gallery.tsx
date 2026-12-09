"use client";
import Image from "next/image";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Images, X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { PropertyImage } from "./property-image";

type Img = { id: string; url: string };

export function Gallery({ images, title }: { images: Img[]; title: string }) {
  const [open, setOpen] = useState(false);
  const [idx, setIdx] = useState(0);
  if (!images.length) return <div className="relative aspect-[16/9] overflow-hidden rounded-2xl"><PropertyImage src={null} alt={title} /></div>;
  const show = (i: number) => { setIdx(i); setOpen(true); };
  const go = (d: number) => setIdx((i) => (i + d + images.length) % images.length);
  return (
    <>
      {/* Mobile: swipeable strip */}
      <div className="scrollbar-none -mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 sm:hidden">
        {images.map((img, i) => (
          <button key={img.id} onClick={() => show(i)} className="relative aspect-[4/3] w-[88%] shrink-0 snap-center overflow-hidden rounded-2xl">
            <PropertyImage src={img.url} alt={`${title} photo ${i + 1}`} priority={i === 0} sizes="90vw" />
            <span className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white">{i + 1}/{images.length}</span>
          </button>
        ))}
      </div>
      {/* Desktop grid */}
      <div className="relative hidden h-[440px] grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-3xl sm:grid">
        {images.slice(0, 5).map((img, i) => (
          <button key={img.id} onClick={() => show(i)} className={`relative overflow-hidden ${i === 0 ? "col-span-2 row-span-2" : ""} ${images.length === 1 ? "col-span-4" : ""}`}>
            <PropertyImage src={img.url} alt={`${title} photo ${i + 1}`} priority={i === 0} sizes={i === 0 ? "50vw" : "25vw"} className="transition duration-300 hover:scale-105" />
          </button>
        ))}
        <button onClick={() => show(0)} className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold shadow-lg">
          <Images className="size-4" /> View all {images.length} photos
        </button>
      </div>
      <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/95" />
          <DialogPrimitive.Content className="fixed inset-0 z-50 flex items-center justify-center outline-none" onKeyDown={(e) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }}>
            <DialogPrimitive.Title className="sr-only">{title} photos</DialogPrimitive.Title>
            <DialogPrimitive.Description className="sr-only">Photo {idx + 1} of {images.length}</DialogPrimitive.Description>
            <div className="relative h-[80dvh] w-full max-w-5xl">
              <Image src={images[idx]!.url} alt={`${title} photo ${idx + 1}`} fill className="object-contain" sizes="100vw" unoptimized={images[idx]!.url.startsWith("/uploads/")} />
            </div>
            <DialogPrimitive.Close className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white" aria-label="Close"><X className="size-6" /></DialogPrimitive.Close>
            {images.length > 1 && (
              <>
                <button onClick={() => go(-1)} className="absolute left-3 rounded-full bg-white/10 p-3 text-white" aria-label="Previous photo"><ChevronLeft className="size-6" /></button>
                <button onClick={() => go(1)} className="absolute right-3 rounded-full bg-white/10 p-3 text-white" aria-label="Next photo"><ChevronRight className="size-6" /></button>
              </>
            )}
            <span className="absolute bottom-6 rounded-full bg-white/10 px-3 py-1 text-sm text-white">{idx + 1} / {images.length}</span>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  );
}
