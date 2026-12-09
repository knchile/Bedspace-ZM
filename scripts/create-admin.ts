/**
 * Create or promote an administrator.
 *   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='StrongPass123' ADMIN_NAME='Your Name' npm run admin:create
 */
import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import { db, pool, schema } from "./_db";

async function main() {
  const email = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME?.trim() || "BedSpaceZM Admin";
  if (!email || !password) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD");
  if (password.length < 12 || !/[A-Za-z]/.test(password) || !/\d/.test(password))
    throw new Error("Admin password must be at least 12 characters and contain letters and numbers");
  const hash = await bcrypt.hash(password, 12);
  const [existing] = await db.select().from(schema.users).where(sql`lower(${schema.users.email}) = ${email}`);
  if (existing) {
    await db.update(schema.users).set({ role: "admin", status: "active", passwordHash: hash, name }).where(eq(schema.users.id, existing.id));
    console.log(`✔ Promoted ${email} to admin and reset password`);
  } else {
    await db.insert(schema.users).values({ email, name, passwordHash: hash, role: "admin" });
    console.log(`✔ Created admin ${email}`);
  }
  await db.insert(schema.auditLogs).values({ actorId: null, action: "admin.create_cli", entityType: "user", entityId: email, details: { via: "scripts/create-admin.ts" } });
  await pool.end();
}

main().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
