"use client";
import { useState } from "react";
import Link from "next/link";
import { Building2, GraduationCap } from "lucide-react";
import { ActionForm, FieldError, FormMessage } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { registerAction } from "@/server/actions/auth";
import { cn } from "@/lib/utils";

export function RegisterForm({ initialRole, institutions }: { initialRole: "student" | "landlord"; institutions: { id: string; label: string }[] }) {
  const [role, setRole] = useState(initialRole);
  const RoleCard = ({ value, icon: Icon, title, desc }: { value: "student" | "landlord"; icon: typeof Building2; title: string; desc: string }) => (
    <button type="button" onClick={() => setRole(value)} aria-pressed={role === value} className={cn("flex flex-col items-start gap-1 rounded-2xl border-2 p-4 text-left transition", role === value ? "border-brand-green bg-brand-green-50/60" : "border-border hover:border-brand-green/40")}>
      <Icon className={cn("size-6", role === value ? "text-brand-green" : "text-muted-foreground")} />
      <span className="font-semibold">{title}</span>
      <span className="text-xs text-muted-foreground">{desc}</span>
    </button>
  );
  return (
    <ActionForm action={registerAction} className="mt-8 grid gap-4">
      {(state) => (
        <>
          <div className="grid grid-cols-2 gap-3">
            <RoleCard value="student" icon={GraduationCap} title="I'm a student" desc="Find & book accommodation" />
            <RoleCard value="landlord" icon={Building2} title="I'm a landlord" desc="List & manage properties" />
          </div>
          <input type="hidden" name="role" value={role} />
          <FormMessage state={state} />
          <div className="grid gap-1.5">
            <Label htmlFor="name">Full name</Label>
            <Input id="name" name="name" autoComplete="name" required />
            <FieldError name="name" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" autoComplete="email" required />
              <FieldError name="email" />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="phone">Phone number</Label>
              <Input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="097 123 4567" required />
              <FieldError name="phone" />
            </div>
          </div>
          {role === "student" && (
            <div className="grid gap-1.5">
              <Label htmlFor="institutionId">University or college</Label>
              <NativeSelect id="institutionId" name="institutionId" defaultValue="">
                <option value="">Select your institution (optional)</option>
                {institutions.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}
              </NativeSelect>
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="password">Password</Label>
              <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} />
              <FieldError name="password" />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="confirmPassword">Confirm password</Label>
              <Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required />
              <FieldError name="confirmPassword" />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">At least 8 characters with a letter and a number.</p>
          <label className="flex items-start gap-2.5 text-sm">
            <input type="checkbox" name="acceptTerms" className="mt-0.5 size-4 accent-[#159447]" required />
            <span>I agree to the <Link href="/terms" className="font-medium text-brand-blue underline" target="_blank">Terms of use</Link> and <Link href="/privacy" className="font-medium text-brand-blue underline" target="_blank">Privacy policy</Link>.</span>
          </label>
          <FieldError name="acceptTerms" />
          <SubmitButton size="lg" pendingText="Creating account…">Create {role} account</SubmitButton>
        </>
      )}
    </ActionForm>
  );
}
