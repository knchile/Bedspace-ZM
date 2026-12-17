import { PageHeader } from "@/components/common/page-header";
import { ActionButton } from "@/components/forms/action-button";
import { Badge } from "@/components/ui/badge";
import { MAX_NAME_LENGTH, SIGNUP_ALERT_THRESHOLD, SPAM_TEXT_PATTERNS } from "@/lib/spam";
import { formatDate } from "@/lib/utils";
import { deleteSpamNotificationsAction } from "@/server/actions/spam";
import { findSpamAccounts, findSpamNotifications } from "@/server/spam";
import { SpamAccounts } from "./spam-accounts";

export const dynamic = "force-dynamic";

export default async function AdminSpam() {
  const [{ deletable, protectedCount }, spamNotifications] = await Promise.all([findSpamAccounts(), findSpamNotifications()]);
  return (
    <>
      <PageHeader title="Spam cleanup" description="Find and remove spam sign-ups and spam notifications. Every deletion is recorded in the audit log." />

      <section className="mb-8">
        <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 className="text-lg font-semibold">1. Review spam accounts</h2>
          <Badge variant={deletable.length ? "red" : "default"}>{deletable.length} found</Badge>
        </div>
        <p className="mb-3 text-sm text-muted-foreground">
          Flags non-admin accounts whose name contains {SPAM_TEXT_PATTERNS.map((p) => `"${p.label}"`).join(", ")}, is longer than {MAX_NAME_LENGTH} characters
          or contains emoji, or whose phone is not a valid +260 mobile number. Accounts with any payment, booking or listing are never listed
          {protectedCount ? <> (<strong>{protectedCount}</strong> flagged account{protectedCount === 1 ? " was" : "s were"} excluded for that reason; review them under Users)</> : null}.
        </p>
        <SpamAccounts
          accounts={deletable.map((a) => ({ id: a.id, name: a.name, email: a.email, phone: a.phone ? `+${a.phone.replace(/^\+/, "")}` : null, role: a.role, joined: formatDate(a.createdAt, true), reasons: a.reasons }))}
        />
        <p className="mt-2 text-xs text-muted-foreground">
          2. Delete selected removes each account with its student/landlord profile and notifications; favourites, enquiries, reviews and
          verification records are removed by cascade. Sign-ins are token-based, so deleted users are signed out on their next request.
        </p>
      </section>

      <section className="mb-8 rounded-2xl border bg-white p-4 shadow-card sm:p-6">
        <div className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 className="text-lg font-semibold">3. Spam notifications</h2>
          <Badge variant={spamNotifications.count ? "red" : "default"}>{spamNotifications.count} found</Badge>
        </div>
        <p className="mb-4 text-sm text-muted-foreground">Notifications whose title or message contains any of the patterns above.</p>
        {!!spamNotifications.sample.length && (
          <ul className="mb-4 grid gap-2">
            {spamNotifications.sample.map((n) => (
              <li key={n.id} className="rounded-xl border bg-surface px-3 py-2 text-sm">
                <span className="block break-words font-medium">{n.title}</span>
                <span className="line-clamp-2 break-words text-xs text-muted-foreground">{n.body}</span>
              </li>
            ))}
            {spamNotifications.count > spamNotifications.sample.length && (
              <li className="text-xs text-muted-foreground">…and {spamNotifications.count - spamNotifications.sample.length} more.</li>
            )}
          </ul>
        )}
        <ActionButton
          variant="destructive"
          size="sm"
          disabled={!spamNotifications.count}
          confirm={`Permanently delete ${spamNotifications.count} spam notification(s)? This cannot be undone.`}
          action={deleteSpamNotificationsAction}
        >
          Delete spam notifications
        </ActionButton>
      </section>

      <p className="text-xs text-muted-foreground">
        Sign-up alert: all admins get a notification when more than {SIGNUP_ALERT_THRESHOLD} accounts are created within one hour (at most one alert per hour).
      </p>
    </>
  );
}
