import { sql } from "drizzle-orm";
import { db } from "@/db";
import { getCurrentUser } from "@/server/session";
import { audit } from "@/server/audit";

const QUERIES = {
  payments: sql`select p.reference, p.created_at, p.paid_at, p.status, p.environment, p.purpose, p.amount, p.currency, p.method, p.provider, p.provider_transaction_id, u.email as payer_email from payments p join users u on u.id = p.user_id order by p.created_at desc limit 20000`,
  bookings: sql`select b.reference, b.created_at, b.status, b.move_in_date, pr.title as property, pr.town, s.email as student_email, l.email as landlord_email from bookings b join properties pr on pr.id = b.property_id join users s on s.id = b.student_id join users l on l.id = b.landlord_id order by b.created_at desc limit 20000`,
  properties: sql`select p.title, p.slug, p.status, p.category, p.town, p.province, p.price_monthly, p.available_rooms, p.view_count, p.created_at, u.email as landlord_email from properties p join users u on u.id = p.landlord_id order by p.created_at desc limit 20000`,
  users: sql`select name, email, role, status, created_at, last_login_at from users order by created_at desc limit 50000`,
} as const;

function csvCell(v: unknown) {
  if (v === null || v === undefined) return "";
  let s = v instanceof Date ? v.toISOString() : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // neutralise spreadsheet formula injection
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return new Response("Forbidden", { status: 403 });
  const type = new URL(req.url).searchParams.get("type") as keyof typeof QUERIES;
  if (!(type in QUERIES)) return new Response("Unknown export type", { status: 400 });
  const r = await db.execute<Record<string, unknown>>(QUERIES[type]);
  const cols = r.fields.map((f) => f.name);
  const body = [cols.join(","), ...r.rows.map((row) => cols.map((c) => csvCell(row[c])).join(","))].join("\n");
  await audit({ actorId: user.id, action: "export.csv", entityType: type, details: { rows: r.rows.length } });
  return new Response(body, {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="bedspacezm-${type}-${new Date().toISOString().slice(0, 10)}.csv"`, "cache-control": "no-store" },
  });
}
