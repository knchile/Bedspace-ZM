import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { RegisterForm } from "./register-form";
import { activeInstitutions } from "@/server/queries/properties";
import { getCurrentUser, dashboardPath } from "@/server/session";

export const metadata: Metadata = { title: "Create an account", description: "Join BedSpaceZM as a student or landlord." };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const user = await getCurrentUser();
  if (user) redirect(dashboardPath(user.role));
  const { role } = await searchParams;
  const insts = await activeInstitutions();
  return (
    <>
      <h1 className="text-3xl font-bold">Create your account</h1>
      <p className="mt-2 text-muted-foreground">Free for students and landlords. It takes less than a minute.</p>
      <RegisterForm initialRole={role === "landlord" ? "landlord" : "student"} institutions={insts.map((i) => ({ id: i.id, label: i.shortName ? `${i.shortName} – ${i.name}` : i.name }))} />
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account? <Link href="/login" className="font-semibold text-brand-blue hover:underline">Sign in</Link>
      </p>
    </>
  );
}
