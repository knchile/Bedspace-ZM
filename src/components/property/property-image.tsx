import Image from "next/image";
import { Building2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function PropertyImage({ src, alt, className, sizes, priority }: { src: string | null; alt: string; className?: string; sizes?: string; priority?: boolean }) {
  if (!src) {
    return (
      <div className={cn("flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-brand-blue-50 via-white to-brand-green-50 text-brand-blue/50", className)}>
        <Building2 className="size-10" />
        <span className="text-xs font-medium">Photos coming soon</span>
      </div>
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes ?? "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"}
      className={cn("object-cover", className)}
      priority={priority}
      unoptimized={src.startsWith("/uploads/")}
    />
  );
}
