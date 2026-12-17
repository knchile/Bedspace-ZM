"use client";
import { useState } from "react";
import { ActionButton } from "@/components/forms/action-button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { deleteSpamAccountsAction } from "@/server/actions/spam";

export type SpamAccountRow = { id: string; name: string; email: string; phone: string | null; role: string; joined: string; reasons: string[] };

/** Step 1 review list with checkboxes, and step 2 "Delete selected". */
export function SpamAccounts({ accounts }: { accounts: SpamAccountRow[] }) {
  const [selected, setSelected] = useState<Set<string>>(() => new Set(accounts.map((a) => a.id)));
  const all = accounts.length > 0 && selected.size === accounts.length;
  const toggle = (id: string) =>
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="overflow-hidden rounded-2xl border bg-white shadow-card">
      <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
        <label className="flex items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            className="size-4 accent-[#159447]"
            checked={all}
            disabled={!accounts.length}
            onChange={() => setSelected(all ? new Set() : new Set(accounts.map((a) => a.id)))}
          />
          Select all ({selected.size} of {accounts.length} selected)
        </label>
        <ActionButton
          variant="destructive"
          size="sm"
          disabled={!selected.size}
          confirm={`Permanently delete ${selected.size} account(s) and their profiles and notifications? This cannot be undone.`}
          action={async () => {
            const fd = new FormData();
            selected.forEach((id) => fd.append("userId", id));
            const res = await deleteSpamAccountsAction({}, fd);
            if (res.ok) setSelected(new Set());
            return res;
          }}
        >
          Delete selected ({selected.size})
        </ActionButton>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10"><span className="sr-only">Select</span></TableHead>
            <TableHead>Account</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Why flagged</TableHead>
            <TableHead>Joined</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {accounts.map((a) => (
            <TableRow key={a.id}>
              <TableCell>
                <input type="checkbox" aria-label={`Select ${a.email}`} className="size-4 accent-[#159447]" checked={selected.has(a.id)} onChange={() => toggle(a.id)} />
              </TableCell>
              <TableCell className="max-w-xs">
                <span className="block break-words font-medium">{a.name}</span>
                <span className="block break-words text-xs text-muted-foreground">{a.email}{a.phone ? ` · ${a.phone}` : ""}</span>
              </TableCell>
              <TableCell><Badge variant="blue" className="capitalize">{a.role}</Badge></TableCell>
              <TableCell><div className="flex flex-wrap gap-1">{a.reasons.map((r) => <Badge key={r} variant="red">{r}</Badge>)}</div></TableCell>
              <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{a.joined}</TableCell>
            </TableRow>
          ))}
          {!accounts.length && (
            <TableRow><TableCell colSpan={5} className="py-10 text-center text-muted-foreground">No spam accounts found. 🎉</TableCell></TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
