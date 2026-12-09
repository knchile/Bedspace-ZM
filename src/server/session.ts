import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { users, type User } from "@/db/schema";

export type Role = User["role"];
export type SessionUser = Pick<User, "id" | "name" | "email" | "phone" | "role" | "status" | "image">;

/**
 * Loads the current user from the database (not just the JWT) so that role
 * changes and suspensions take effect immediately.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;
  const [user] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      role: users.role,
      status: users.status,
      image: users.image,
    })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);
  if (!user || user.status !== "active") return null;
  return user;
});

/** For pages: redirect when not authorised. */
export async function requireRole(...roles: Role[]): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (roles.length && !roles.includes(user.role)) redirect("/dashboard");
  return user;
}

export class AuthError extends Error {
  constructor(message = "You are not allowed to perform this action.") {
    super(message);
  }
}

/** For server actions / API routes: throw instead of redirecting. */
export async function assertRole(...roles: Role[]): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new AuthError("Please sign in to continue.");
  if (roles.length && !roles.includes(user.role)) throw new AuthError();
  return user;
}

export function dashboardPath(role: Role) {
  return role === "admin" ? "/admin" : role === "landlord" ? "/landlord" : "/student";
}
