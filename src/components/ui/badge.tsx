import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap [&_svg]:size-3.5",
  {
    variants: {
      variant: {
        default: "bg-brand-green-50 text-brand-green-dark",
        blue: "bg-brand-blue-50 text-brand-blue",
        orange: "bg-brand-orange-50 text-brand-orange-dark",
        red: "bg-red-50 text-red-700",
        gray: "bg-surface text-muted-foreground",
        outline: "border border-border text-foreground",
        solid: "bg-brand-green text-white",
        solidOrange: "bg-brand-orange text-white",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

function Badge({ className, variant, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
export { Badge, badgeVariants };
