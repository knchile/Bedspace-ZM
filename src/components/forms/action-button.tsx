"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button, type ButtonProps } from "@/components/ui/button";
import type { ActionState } from "@/lib/validation";

/** Button that invokes a server action (no form fields) with optional confirmation. */
export function ActionButton({ action, confirm, children, ...props }: Omit<ButtonProps, "onClick" | "action"> & { action: () => Promise<ActionState | void>; confirm?: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <Button
      {...props}
      disabled={pending || props.disabled}
      onClick={() => {
        if (confirm && !window.confirm(confirm)) return;
        start(async () => {
          const res = await action();
          if (!res) return router.refresh();
          if (res.ok === false) toast.error(res.message ?? "Something went wrong");
          else if (res.message) toast.success(res.message);
          if (res.redirectTo && /^https?:\/\//.test(res.redirectTo)) window.location.assign(res.redirectTo);
          else if (res.redirectTo) router.push(res.redirectTo);
          router.refresh();
        });
      }}
    >
      {pending && <Loader2 className="animate-spin" />}
      {children}
    </Button>
  );
}
