"use client";
import * as React from "react";
import { Dialog as SheetPrimitive } from "radix-ui";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

const Sheet = SheetPrimitive.Root;
const SheetTrigger = SheetPrimitive.Trigger;
const SheetClose = SheetPrimitive.Close;

function SheetContent({
  className,
  children,
  side = "right",
  title,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & { side?: "left" | "right" | "bottom"; title: string }) {
  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] data-[state=open]:animate-fade-in" />
      <SheetPrimitive.Content
        className={cn(
          "fixed z-50 flex flex-col gap-4 bg-white shadow-2xl transition-transform data-[state=open]:animate-fade-in",
          side === "right" && "inset-y-0 right-0 h-full w-[88%] max-w-sm",
          side === "left" && "inset-y-0 left-0 h-full w-[88%] max-w-sm",
          side === "bottom" && "inset-x-0 bottom-0 max-h-[90dvh] rounded-t-3xl",
          className,
        )}
        {...props}
      >
        <div className="flex items-center justify-between border-b px-5 py-4">
          <SheetPrimitive.Title className="text-base font-semibold">{title}</SheetPrimitive.Title>
          <SheetPrimitive.Description className="sr-only">{title}</SheetPrimitive.Description>
          <SheetPrimitive.Close className="rounded-lg p-1.5 hover:bg-surface" aria-label="Close">
            <X className="size-5" />
          </SheetPrimitive.Close>
        </div>
        <div className="flex-1 overflow-y-auto px-5 pb-6">{children}</div>
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  );
}
export { Sheet, SheetTrigger, SheetClose, SheetContent };
