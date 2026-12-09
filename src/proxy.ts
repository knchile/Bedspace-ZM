import NextAuth from "next-auth";
import { authConfig } from "./auth.config";

// Optimistic route protection only. Every page, server action and API route
// re-checks the session and role against the database on the server.
export default NextAuth(authConfig).auth;

export const config = {
  matcher: ["/student/:path*", "/landlord/:path*", "/admin/:path*", "/account/:path*", "/notifications/:path*", "/pay/:path*", "/dashboard"],
};
