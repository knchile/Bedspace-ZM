import "server-only";
import { db, type Tx } from "@/db";
import { auditLogs } from "@/db/schema";
import { clientIp } from "./request";

export async function audit(
  entry: { actorId: string | null; action: string; entityType: string; entityId?: string | null; details?: Record<string, unknown> },
  tx?: Tx,
) {
  let ip: string | null = null;
  try {
    ip = await clientIp();
  } catch {
    ip = null; // outside a request (scripts / cron)
  }
  await (tx ?? db).insert(auditLogs).values({
    actorId: entry.actorId,
    action: entry.action,
    entityType: entry.entityType,
    entityId: entry.entityId ?? null,
    details: entry.details ?? {},
    ipAddress: ip,
  });
}
