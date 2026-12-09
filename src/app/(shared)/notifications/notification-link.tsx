"use client";
import { useRouter } from "next/navigation";
import { markNotificationReadAction } from "@/server/actions/engagement";

export function NotificationLink({ id, href, unread, children }: { id: string; href: string; unread: boolean; children: React.ReactNode }) {
  const router = useRouter();
  return (
    <a
      href={href}
      onClick={async (e) => {
        e.preventDefault();
        if (unread) await markNotificationReadAction(id);
        if (href !== "#") router.push(href);
        router.refresh();
      }}
      className="flex items-start gap-3 p-4 hover:bg-surface/60"
    >
      {children}
    </a>
  );
}
