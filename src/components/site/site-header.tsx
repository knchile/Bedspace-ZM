import Link from "next/link";
import { and, eq, isNull, sql } from "drizzle-orm";
import { Bell, Plus } from "lucide-react";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { getCurrentUser, dashboardPath } from "@/server/session";
import { MobileNav } from "./mobile-nav";
import { UserMenu } from "./user-menu";

export const NAV_LINKS = [
  { href: "/search", label: "Find accommodation" },
  { href: "/accommodation", label: "Locations" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/list-your-property", label: "For landlords" },
];

export async function unreadCount(userId: string) {
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(notifications).where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
  return r?.n ?? 0;
}

export async function SiteHeader() {
  const user = await getCurrentUser();
  const unread = user ? await unreadCount(user.id) : 0;
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-white/90 backdrop-blur-md supports-[backdrop-filter]:bg-white/80">
      <div className="container-page flex h-16 items-center justify-between gap-4 lg:h-[72px]">
        <Logo priority />
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {NAV_LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-lg px-3 py-2 text-sm font-medium text-foreground/80 transition-colors hover:bg-surface hover:text-foreground">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          {user ? (
            <>
              {user.role === "landlord" && (
                <Button asChild size="sm" variant="orange" className="hidden sm:inline-flex">
                  <Link href="/landlord/properties/new"><Plus /> List property</Link>
                </Button>
              )}
              <Link href="/notifications" className="relative flex size-10 items-center justify-center rounded-xl hover:bg-surface" aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}>
                <Bell className="size-5" />
                {unread > 0 && (
                  <span className="absolute right-1.5 top-1.5 flex min-w-4 items-center justify-center rounded-full bg-brand-orange px-1 text-[10px] font-bold text-white">{unread > 9 ? "9+" : unread}</span>
                )}
              </Link>
              <UserMenu name={user.name} email={user.email} role={user.role} dashboard={dashboardPath(user.role)} />
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                <Link href="/login">Sign in</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/register">Sign up</Link>
              </Button>
            </>
          )}
          <MobileNav loggedIn={!!user} dashboard={user ? dashboardPath(user.role) : null} />
        </div>
      </div>
    </header>
  );
}
