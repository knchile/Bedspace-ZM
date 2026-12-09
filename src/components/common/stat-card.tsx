import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const tones = {
  green: "bg-brand-green-50 text-brand-green",
  blue: "bg-brand-blue-50 text-brand-blue",
  orange: "bg-brand-orange-50 text-brand-orange-dark",
  gray: "bg-surface text-muted-foreground",
};

export function StatCard({ label, value, icon: Icon, tone = "blue", hint }: { label: string; value: React.ReactNode; icon: LucideIcon; tone?: keyof typeof tones; hint?: string }) {
  return (
    <div className="rounded-2xl border bg-white p-4 shadow-card sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
          <p className="mt-2 text-2xl font-bold sm:text-3xl">{value}</p>
          {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
        </div>
        <div className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", tones[tone])}>
          <Icon className="size-5" />
        </div>
      </div>
    </div>
  );
}
