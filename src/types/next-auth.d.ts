import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: { id: string; role: "student" | "landlord" | "admin" } & DefaultSession["user"];
  }
  interface User {
    role?: "student" | "landlord" | "admin";
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    id?: string;
    role?: "student" | "landlord" | "admin";
  }
}
