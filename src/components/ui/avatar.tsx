import { cn, initials } from "@/lib/utils";
export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span className={cn("inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-blue-50 text-sm font-semibold text-brand-blue", className)}>
      {initials(name) || "?"}
    </span>
  );
}
