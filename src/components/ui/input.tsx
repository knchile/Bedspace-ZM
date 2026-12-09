import * as React from "react";
import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      className={cn(
        "flex h-11 w-full rounded-xl border border-input bg-white px-3.5 py-2 text-sm shadow-xs transition-colors placeholder:text-muted-foreground/70 focus-visible:border-brand-blue focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand-blue/15 disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-destructive file:mr-3 file:rounded-lg file:border-0 file:bg-brand-blue-50 file:px-3 file:py-1 file:text-sm file:font-medium file:text-brand-blue",
        className,
      )}
      {...props}
    />
  );
}
export { Input };
