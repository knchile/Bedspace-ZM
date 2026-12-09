import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function Pagination({ page, pages, makeHref }: { page: number; pages: number; makeHref: (p: number) => string }) {
  if (pages <= 1) return null;
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  const item = "inline-flex h-10 min-w-10 items-center justify-center rounded-xl border bg-white px-3 text-sm font-medium";
  return (
    <nav className="mt-10 flex items-center justify-center gap-1.5" aria-label="Pagination">
      {page > 1 ? (
        <Link href={makeHref(page - 1)} className={item} aria-label="Previous page"><ChevronLeft className="size-4" /></Link>
      ) : (
        <span className={cn(item, "opacity-40")}><ChevronLeft className="size-4" /></span>
      )}
      {nums.map((n, i) => (
        <span key={n} className="contents">
          {i > 0 && nums[i - 1]! < n - 1 && <span className="px-1 text-muted-foreground">…</span>}
          <Link href={makeHref(n)} aria-current={n === page ? "page" : undefined} className={cn(item, n === page && "border-brand-blue bg-brand-blue text-white")}>{n}</Link>
        </span>
      ))}
      {page < pages ? (
        <Link href={makeHref(page + 1)} className={item} aria-label="Next page"><ChevronRight className="size-4" /></Link>
      ) : (
        <span className={cn(item, "opacity-40")}><ChevronRight className="size-4" /></span>
      )}
    </nav>
  );
}
