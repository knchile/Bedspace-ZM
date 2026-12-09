import "server-only";
import { db, type Tx } from "@/db";
import { notifications, users } from "@/db/schema";
import { eq } from "drizzle-orm";

export type NotificationInput = {
  userId: string;
  type:
    | "booking"
    | "payment"
    | "verification"
    | "enquiry"
    | "listing"
    | "account"
    | "report"
    | "system";
  title: string;
  body: string;
  link?: string;
};

export async function notify(input: NotificationInput | NotificationInput[], tx?: Tx) {
  const rows = Array.isArray(input) ? input : [input];
  if (!rows.length) return;
  await (tx ?? db).insert(notifications).values(rows.map((r) => ({ ...r, link: r.link ?? null })));
}

export async function notifyAdmins(input: Omit<NotificationInput, "userId">, tx?: Tx) {
  const admins = await (tx ?? db).select({ id: users.id }).from(users).where(eq(users.role, "admin"));
  await notify(admins.map((a) => ({ ...input, userId: a.id })), tx);
}
