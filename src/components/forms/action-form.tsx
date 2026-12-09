"use client";
import * as React from "react";
import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { ActionState } from "@/lib/validation";

type Action = (prev: ActionState, fd: FormData) => Promise<ActionState>;

const ErrorsContext = React.createContext<ActionState["errors"]>(undefined);
export const useFieldErrors = () => React.useContext(ErrorsContext);
const PendingContext = React.createContext(false);
/** True while the enclosing ActionForm's action is running. */
export const useActionPending = () => React.useContext(PendingContext);

/**
 * Wraps a server action with useActionState, shows toasts, and exposes field
 * errors to children via context. Works without JS as a plain form post.
 */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess = false,
  onSuccess,
  ...rest
}: {
  action: Action;
  children: React.ReactNode | ((state: ActionState) => React.ReactNode);
  className?: string;
  resetOnSuccess?: boolean;
  onSuccess?: (s: ActionState) => void;
} & Omit<React.ComponentProps<"form">, "action" | "children" | "onSubmit">) {
  const [state, formAction, pending] = useActionState(action, {} as ActionState);
  const router = useRouter();
  const ref = React.useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!state || state.ok === undefined) return;
    if (state.ok) {
      if (state.message) toast.success(state.message);
      if (resetOnSuccess) ref.current?.reset();
      onSuccess?.(state);
      if (state.redirectTo && /^https?:\/\//.test(state.redirectTo)) window.location.assign(state.redirectTo);
      else if (state.redirectTo) {
        router.push(state.redirectTo);
        router.refresh();
      }
      else router.refresh();
    } else if (state.message) {
      toast.error(state.message);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <ErrorsContext.Provider value={state?.errors}>
      <PendingContext.Provider value={pending}>
        <form
          ref={ref}
          action={formAction}
          // React 19 resets uncontrolled form fields after a form action completes, which would wipe the
          // user's input when validation fails. Dispatch manually so fields keep their values; the
          // `action` prop above still gives a working no-JS fallback.
          onSubmit={(e) => {
            e.preventDefault();
            if (pending) return;
            const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
            const fd = new FormData(e.currentTarget, submitter);
            React.startTransition(() => formAction(fd));
          }}
          className={className}
          {...rest}
        >
          {typeof children === "function" ? children(state) : children}
        </form>
      </PendingContext.Provider>
    </ErrorsContext.Provider>
  );
}

export function FieldError({ name }: { name: string }) {
  const errors = useFieldErrors();
  const msg = errors?.[name]?.[0];
  return msg ? <p className="text-xs font-medium text-destructive">{msg}</p> : null;
}

export function FormMessage({ state }: { state: ActionState }) {
  if (!state?.message || state.ok) return null;
  return <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{state.message}</div>;
}
