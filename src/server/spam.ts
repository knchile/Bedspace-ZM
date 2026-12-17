import "server-only";
import { and, eq, gt, inArray, ne, or, sql } from "drizzle-orm";
import { db, type Tx } from "@/db";
import { landlordProfiles, notifications, studentProfiles, users } from "@/db/schema";
import { SIGNUP_ALERT_THRESHOLD, SPAM_TEXT_PATTERNS, accountSpamReasons, isSpamMessage } from "@/lib/spam";
import { audit } from "./audit";
import { notifyAdmins } from "./notifications";

export type SpamAccount = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: "student" | "landlord" | "admin";
  createdAt: Date;
  reasons: string[];
};

/**
 * An account is protected (never offered for deletion) when it holds real
 * activity: any payment, any booking (as student or landlord) or any listing.
 * These are BedSpaceZM's equivalents of payments / enrolments / progress.
 */
// Fully qualified on purpose: a bare "id" inside these subqueries would bind to the subquery's own table.
const isProtected = sql<boolean>`(
  exists (select 1 from payments p where p.user_id = "users"."id")
  or exists (select 1 from bookings b where b.student_id = "users"."id" or b.landlord_id = "users"."id")
  or exists (select 1 from properties pr where pr.landlord_id = "users"."id")
)`;

async function scanAccounts(executor: Tx | typeof db = db, ids?: string[]) {
  const rows = await executor
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      role: users.role,
      createdAt: users.createdAt,
      protected: isProtected,
    })
    .from(users)
    .where(and(ne(users.role, "admin"), ids ? inArray(users.id, ids) : undefined))
    .orderBy(sql`${users.createdAt} desc`);
  const deletable: SpamAccount[] = [];
  let protectedCount = 0;
  for (const { protected: prot, ...u } of rows) {
    const reasons = accountSpamReasons(u);
    if (!reasons.length) continue;
    if (prot) protectedCount++;
    else deletable.push({ ...u, reasons });
  }
  return { deletable, protectedCount };
}

/** Step 1: accounts that match the spam rules and have no payments, bookings or listings. */
export function findSpamAccounts() {
  return scanAccounts();
}

/**
 * Step 2: delete the given accounts and their related records. Every id is
 * re-checked inside the transaction, so a stale or tampered list can never
 * remove an admin, a non-spam account or one that has since gained activity.
 */
export async function deleteSpamAccounts(ids: string[], actorId: string) {
  return db.transaction(async (tx) => {
    // Lock the rows so a concurrent booking/payment cannot slip in mid-delete.
    await tx.select({ id: users.id }).from(users).where(inArray(users.id, ids)).for("update");
    const { deletable } = await scanAccounts(tx, ids);
    const targetIds = deletable.map((u) => u.id);
    if (!targetIds.length) return { users: 0, notifications: 0, profiles: 0, skipped: ids.length };

    const deletedNotifications = await tx.delete(notifications).where(inArray(notifications.userId, targetIds)).returning({ id: notifications.id });
    const deletedStudent = await tx.delete(studentProfiles).where(inArray(studentProfiles.userId, targetIds)).returning({ id: studentProfiles.userId });
    const deletedLandlord = await tx.delete(landlordProfiles).where(inArray(landlordProfiles.userId, targetIds)).returning({ id: landlordProfiles.userId });
    // Remaining child rows (favourites, enquiries & messages, reviews, verification
    // records) are removed by ON DELETE CASCADE. Sessions are stateless JWTs: once
    // the user row is gone, getCurrentUser() returns null and they are signed out.
    const deletedUsers = await tx.delete(users).where(inArray(users.id, targetIds)).returning({ id: users.id });

    const result = {
      users: deletedUsers.length,
      notifications: deletedNotifications.length,
      profiles: deletedStudent.length + deletedLandlord.length,
      skipped: ids.length - deletedUsers.length,
    };
    await audit(
      {
        actorId,
        action: "spam.delete_accounts",
        entityType: "user",
        details: { ...result, accounts: deletable.map((u) => ({ id: u.id, email: u.email, name: u.name.slice(0, 80), reasons: u.reasons })) },
      },
      tx,
    );
    return result;
  });
}

/** Notifications whose title or message contains one of the spam text patterns. */
async function scanNotifications(executor: Tx | typeof db = db) {
  // Cheap SQL pre-filter, then the exact JS rules decide (same rules as the account scan).
  const likes = sql`array[${sql.join(SPAM_TEXT_PATTERNS.map((p) => sql`${`%${p.like}%`}`), sql`, `)}]::text[]`;
  const rows = await executor
    .select({ id: notifications.id, title: notifications.title, body: notifications.body, createdAt: notifications.createdAt })
    .from(notifications)
    .where(or(sql`${notifications.body} ilike any(${likes})`, sql`${notifications.title} ilike any(${likes})`));
  return rows.filter((n) => isSpamMessage(n.title, n.body));
}

/** Step 3 preview. */
export async function findSpamNotifications() {
  const rows = await scanNotifications();
  return { count: rows.length, sample: rows.slice(0, 10) };
}

/** Step 3: delete every notification that matches the spam text patterns. */
export async function deleteSpamNotifications(actorId: string) {
  return db.transaction(async (tx) => {
    const ids = (await scanNotifications(tx)).map((n) => n.id);
    let deleted = 0;
    for (let i = 0; i < ids.length; i += 1000) {
      const chunk = ids.slice(i, i + 1000);
      deleted += (await tx.delete(notifications).where(inArray(notifications.id, chunk)).returning({ id: notifications.id })).length;
    }
    await audit({ actorId, action: "spam.delete_notifications", entityType: "notification", details: { deleted } }, tx);
    return deleted;
  });
}

export const SIGNUP_ALERT_TITLE = "Unusual sign-up activity";

/**
 * Called after every successful registration. When more than
 * SIGNUP_ALERT_THRESHOLD accounts were created in the last hour, alert every
 * admin, at most once per hour.
 */
export async function checkSignupSpike() {
  await db.transaction(async (tx) => {
    // Serialise concurrent sign-ups so only one of them sends the alert.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('signup-spike-alert'))`);
    const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const [{ n } = { n: 0 }] = await tx
      .select({ n: sql<number>`count(*)::int` })
      .from(users)
      .where(and(ne(users.role, "admin"), gt(users.createdAt, hourAgo)));
    if (n <= SIGNUP_ALERT_THRESHOLD) return;
    const [recent] = await tx
      .select({ id: notifications.id })
      .from(notifications)
      .where(and(eq(notifications.type, "system"), eq(notifications.title, SIGNUP_ALERT_TITLE), gt(notifications.createdAt, hourAgo)))
      .limit(1);
    if (recent) return;
    await notifyAdmins(
      {
        type: "system",
        title: SIGNUP_ALERT_TITLE,
        body: `${n} new accounts were created in the last hour (alert threshold: more than ${SIGNUP_ALERT_THRESHOLD}). Review them for spam.`,
        link: "/admin/spam",
      },
      tx,
    );
    await audit({ actorId: null, action: "spam.signup_spike_alert", entityType: "user", details: { signupsLastHour: n, threshold: SIGNUP_ALERT_THRESHOLD } }, tx);
  });
}
