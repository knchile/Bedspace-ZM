import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "./login-form";
import { getCurrentUser, dashboardPath } from "@/server/session";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const user = await getCurrentUser();
  if (user) redirect(dashboardPath(user.role));
  const { callbackUrl } = await searchParams;
  return (
    <>
      <h1 className="text-3xl font-bold">Welcome back</h1>
      <p className="mt-2 text-muted-foreground">Sign in to manage your bookings, enquiries and listings.</p>
      <LoginForm callbackUrl={callbackUrl ?? ""} />
      <p className="mt-6 text-center text-sm text-muted-foreground">
        New to BedSpaceZM? <Link href="/register" className="font-semibold text-brand-blue hover:underline">Create a free account</Link>
      </p>
      <p className="mt-2 text-center text-xs text-muted-foreground">Forgot your password? Contact <Link href="/contact" className="underline">support</Link> to reset it.</p>
    </>
  );
}
