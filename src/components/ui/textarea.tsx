import * as React from "react";
import { cn } from "@/lib/utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "flex min-h-24 w-full rounded-xl border border-input bg-white px-3.5 py-2.5 text-sm shadow-xs placeholder:text-muted-foreground/70 focus-visible:border-brand-blue focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand-blue/15 disabled:opacity-60 aria-invalid:border-destructive",
        className,
      )}
      {...props}
    />
  );
}
export { Textarea };
