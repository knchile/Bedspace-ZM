import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className, href = "/", priority = false }: { className?: string; href?: string; priority?: boolean }) {
  return (
    <Link href={href} className={cn("inline-flex shrink-0 items-center", className)} aria-label="BedSpaceZM.com home">
      <Image src="/brand/logo.webp" alt="BedSpaceZM.com" width={977} height={178} priority={priority} className="h-8 w-auto sm:h-9" />
    </Link>
  );
}

export function LogoMark({ className }: { className?: string }) {
  return <Image src="/brand/icon-192.png" alt="" width={192} height={192} className={cn("size-10", className)} />;
}
