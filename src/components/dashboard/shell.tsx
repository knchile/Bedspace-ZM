import { SiteHeader } from "@/components/site/site-header";
import { SideNav, type NavItem } from "./side-nav";

export function DashboardShell({ nav, title, children }: { nav: NavItem[]; title: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <SiteHeader />
      <div className="container-page flex-1 py-5 lg:grid lg:grid-cols-[240px_1fr] lg:gap-8 lg:py-8">
        <SideNav items={nav} title={title} />
        <main className="min-w-0 pb-16">{children}</main>
      </div>
    </div>
  );
}
