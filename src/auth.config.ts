import type { NextAuthConfig } from "next-auth";

type Role = "student" | "landlord" | "admin";

/** Edge-safe Auth.js config shared by the proxy (middleware) and the server. */
export const authConfig = {
  pages: { signIn: "/login" },
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 14 },
  trustHost: true,
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id as string;
        token.role = (user as { role: Role }).role;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as Role;
      }
      return session;
    },
    authorized({ auth, request }) {
      const { pathname } = request.nextUrl;
      const role = auth?.user?.role;
      const area = pathname.split("/")[1];
      const protectedAreas: Record<string, Role[]> = {
        student: ["student"],
        landlord: ["landlord"],
        admin: ["admin"],
        account: ["student", "landlord", "admin"],
        notifications: ["student", "landlord", "admin"],
        pay: ["student", "landlord", "admin"],
        dashboard: ["student", "landlord", "admin"],
      };
      const allowed = protectedAreas[area];
      if (!allowed) return true;
      if (!auth?.user) return false; // redirect to /login
      if (role && !allowed.includes(role)) {
        return Response.redirect(new URL("/dashboard", request.nextUrl));
      }
      return true;
    },
  },
} satisfies NextAuthConfig;
