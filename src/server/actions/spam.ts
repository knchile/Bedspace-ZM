"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import type { ActionState } from "@/lib/validation";
import { assertRole } from "../session";
import { deleteSpamAccounts, deleteSpamNotifications } from "../spam";

const idsSchema = z.array(z.uuid()).min(1).max(500);

export async function deleteSpamAccountsAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await assertRole("admin");
  const parsed = idsSchema.safeParse([...new Set(fd.getAll("userId").map(String))]);
  if (!parsed.success) return { ok: false, message: "Select between 1 and 500 accounts to delete." };
  const ids = parsed.data.filter((id) => id !== admin.id);
  if (!ids.length) return { ok: false, message: "Nothing to delete." };
  const r = await deleteSpamAccounts(ids, admin.id);
  revalidatePath("/admin/spam");
  revalidatePath("/admin/users");
  if (!r.users) return { ok: false, message: "None of the selected accounts can be deleted any more (they no longer match the spam rules or now have activity)." };
  return {
    ok: true,
    message:
      `Deleted ${r.users} account${r.users === 1 ? "" : "s"}, ${r.profiles} profile${r.profiles === 1 ? "" : "s"} and ${r.notifications} notification${r.notifications === 1 ? "" : "s"}.` +
      (r.skipped ? ` ${r.skipped} skipped because they no longer qualify.` : ""),
  };
}

export async function deleteSpamNotificationsAction(): Promise<ActionState> {
  const admin = await assertRole("admin");
  const deleted = await deleteSpamNotifications(admin.id);
  revalidatePath("/admin/spam");
  return { ok: true, message: deleted ? `Deleted ${deleted} spam notification${deleted === 1 ? "" : "s"}.` : "No spam notifications found." };
}
