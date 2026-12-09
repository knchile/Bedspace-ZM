import { PageHeader } from "@/components/common/page-header";
import { requireRole } from "@/server/session";
import { PasswordForm } from "./password-form";
import { ActionButton } from "@/components/forms/action-button";
import { logoutAction } from "@/server/actions/auth";

export default async function AccountPage() {
  const me = await requireRole();
  return (
    <div className="max-w-2xl">
      <PageHeader title="Account settings" description={`Signed in as ${me.email}`} />
      <section className="rounded-2xl border bg-white p-5 shadow-card sm:p-6">
        <h2 className="text-lg font-semibold">Change password</h2>
        <PasswordForm />
      </section>
      <section className="mt-5 rounded-2xl border bg-white p-5 shadow-card sm:p-6">
        <h2 className="text-lg font-semibold">Sign out</h2>
        <p className="mt-1 text-sm text-muted-foreground">Sign out of BedSpaceZM on this device.</p>
        <ActionButton action={async () => { "use server"; await logoutAction(); }} variant="outline" className="mt-4">Sign out</ActionButton>
      </section>
      <p className="mt-5 text-sm text-muted-foreground">To delete your account or export your data, contact support. Records linked to bookings and payments are retained as required by law.</p>
    </div>
  );
}
