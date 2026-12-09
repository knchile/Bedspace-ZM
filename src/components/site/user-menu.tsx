"use client";
import Link from "next/link";
import { LayoutDashboard, LogOut, Settings, Bell } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar } from "@/components/ui/avatar";
import { logoutAction } from "@/server/actions/auth";

export function UserMenu({ name, email, role, dashboard }: { name: string; email: string; role: string; dashboard: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="hidden rounded-full outline-none ring-brand-blue/30 focus-visible:ring-4 sm:block" aria-label="Account menu">
        <Avatar name={name} />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuLabel>
          <span className="block truncate text-sm font-semibold text-foreground">{name}</span>
          <span className="block truncate">{email}</span>
          <span className="mt-1 inline-block rounded-full bg-brand-blue-50 px-2 py-0.5 text-[11px] font-semibold capitalize text-brand-blue">{role}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><Link href={dashboard}><LayoutDashboard /> Dashboard</Link></DropdownMenuItem>
        <DropdownMenuItem asChild><Link href="/notifications"><Bell /> Notifications</Link></DropdownMenuItem>
        <DropdownMenuItem asChild><Link href="/account"><Settings /> Account settings</Link></DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => logoutAction()} className="text-destructive"><LogOut /> Sign out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
