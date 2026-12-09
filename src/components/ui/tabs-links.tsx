import Link from "next/link";
import { cn } from "@/lib/utils";

/** URL-driven tabs (server-friendly; works without JS). */
export function TabLinks({ tabs, active }: { tabs: { href: string; label: string; count?: number; key: string }[]; active: string }) {
  return (
    <div className="scrollbar-none -mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
      {tabs.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          className={cn(
            "inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
            active === t.key ? "border-brand-blue bg-brand-blue text-white" : "bg-white text-muted-foreground hover:text-foreground",
          )}
        >
          {t.label}
          {t.count !== undefined && (
            <span className={cn("rounded-full px-1.5 text-xs", active === t.key ? "bg-white/20" : "bg-surface")}>{t.count}</span>
          )}
        </Link>
      ))}
    </div>
  );
}
