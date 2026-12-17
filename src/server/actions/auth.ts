"use server";
import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import { AuthError as NextAuthError } from "next-auth";
import { signIn, signOut } from "@/auth";
import { db } from "@/db";
import { landlordProfiles, studentProfiles, users } from "@/db/schema";
import { changePasswordSchema, fieldErrors, formToObject, loginSchema, registerSchema, type ActionState } from "@/lib/validation";
import { rateLimit } from "../rate-limit";
import { clientIp } from "../request";
import { assertRole, dashboardPath } from "../session";
import { notify } from "../notifications";
import { checkSignupSpike } from "../spam";

function safeCallback(url: unknown) {
  const s = typeof url === "string" ? url : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : null;
}

export async function registerAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const ip = await clientIp();
  const rl = await rateLimit(`register:${ip}`, 10, 60 * 60);
  if (!rl.ok) return { ok: false, message: "Too many sign-up attempts. Please try again later." };

  const parsed = registerSchema.safeParse(formToObject(fd));
  if (!parsed.success) return fieldErrors(parsed.error);
  const d = parsed.data;
  const email = d.email.toLowerCase();

  const [exists] = await db.select({ id: users.id }).from(users).where(sql`lower(${users.email}) = ${email}`).limit(1);
  if (exists) return { ok: false, message: "An account with this email already exists.", errors: { email: ["Email already registered"] } };

  const passwordHash = await bcrypt.hash(d.password, 12);
  await db.transaction(async (tx) => {
    const [u] = await tx.insert(users).values({ name: d.name, email, phone: d.phone, passwordHash, role: d.role }).returning({ id: users.id });
    if (d.role === "student") {
      await tx.insert(studentProfiles).values({ userId: u!.id, institutionId: d.institutionId });
    } else {
      await tx.insert(landlordProfiles).values({ userId: u!.id });
    }
    await notify(
      {
        userId: u!.id,
        type: "account",
        title: "Welcome to BedSpaceZM",
        body:
          d.role === "landlord"
            ? "Complete your profile and submit verification documents to earn a Verified badge."
            : "Start searching for accommodation near your institution and save your favourites.",
        link: d.role === "landlord" ? "/landlord/verification" : "/search",
      },
      tx,
    );
  });

  // Best-effort: a failure here must never block the new user's sign-up.
  await checkSignupSpike().catch((err) => console.error("signup spike check failed", err));

  try {
    await signIn("credentials", { email, password: d.password, redirect: false });
  } catch {
    return { ok: true, message: "Account created. Please sign in.", redirectTo: "/login" };
  }
  return { ok: true, message: "Welcome to BedSpaceZM!", redirectTo: d.role === "landlord" ? "/landlord" : "/student" };
}

export async function loginAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const raw = formToObject(fd);
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) return fieldErrors(parsed.error);
  try {
    await signIn("credentials", { email: parsed.data.email.toLowerCase(), password: parsed.data.password, redirect: false });
  } catch (err) {
    if (err instanceof NextAuthError) return { ok: false, message: "Invalid email or password, or too many attempts. Please try again." };
    throw err;
  }
  const [u] = await db.select({ role: users.role }).from(users).where(sql`lower(${users.email}) = ${parsed.data.email.toLowerCase()}`).limit(1);
  return { ok: true, redirectTo: safeCallback(raw.callbackUrl) ?? dashboardPath(u?.role ?? "student") };
}

export async function logoutAction() {
  await signOut({ redirectTo: "/" });
}

export async function changePasswordAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await assertRole();
  const parsed = changePasswordSchema.safeParse(formToObject(fd));
  if (!parsed.success) return fieldErrors(parsed.error);
  const rl = await rateLimit(`pwchange:${me.id}`, 5, 15 * 60);
  if (!rl.ok) return { ok: false, message: "Too many attempts. Try again later." };
  const [u] = await db.select().from(users).where(eq(users.id, me.id));
  if (!u || !(await bcrypt.compare(parsed.data.currentPassword, u.passwordHash)))
    return { ok: false, message: "Current password is incorrect.", errors: { currentPassword: ["Incorrect password"] } };
  await db.update(users).set({ passwordHash: await bcrypt.hash(parsed.data.newPassword, 12) }).where(eq(users.id, me.id));
  return { ok: true, message: "Password updated." };
}
