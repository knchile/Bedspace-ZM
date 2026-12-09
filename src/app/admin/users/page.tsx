import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { landlordProfiles, users } from "@/db/schema";
import { PageHeader } from "@/components/common/page-header";
import { VerificationBadge } from "@/components/common/status-badge";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { TabLinks } from "@/components/ui/tabs-links";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { NoteAction } from "@/components/admin/note-action";
import { revokeVerificationAction, setUserStatusAction } from "@/server/actions/admin";
import { formatDate } from "@/lib/utils";

const ROLES = ["all", "student", "landlord", "admin", "suspended"] as const;

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ role?: string; q?: string }> }) {
  const sp = await searchParams;
  const role = ROLES.includes(sp.role as never) ? (sp.role as (typeof ROLES)[number]) : "all";
  const q = sp.q?.trim().slice(0, 80);
  const rows = await db
    .select({ u: users, vs: landlordProfiles.verificationStatus, listings: sql<number>`(select count(*)::int from properties p where p.landlord_id = ${users.id})` })
    .from(users)
    .leftJoin(landlordProfiles, eq(landlordProfiles.userId, users.id))
    .where(
      and(
        role === "all" ? sql`true` : role === "suspended" ? eq(users.status, "suspended") : eq(users.role, role),
        q ? or(ilike(users.name, `%${q}%`), ilike(users.email, `%${q}%`), ilike(users.phone, `%${q.replace(/^0/, "")}%`)) : sql`true`,
      ),
    )
    .orderBy(desc(users.createdAt))
    .limit(200);
  return (
    <>
      <PageHeader title="Users" description="Search accounts, suspend suspicious users or revoke verification." />
      <div className="mb-4"><TabLinks active={role} tabs={ROLES.map((r) => ({ key: r, href: `?role=${r}`, label: r[0]!.toUpperCase() + r.slice(1) }))} /></div>
      <form className="mb-4 max-w-sm"><input type="hidden" name="role" value={role} /><Input name="q" defaultValue={q} placeholder="Search name, email or phone…" /></form>
      <div className="overflow-hidden rounded-2xl border bg-white shadow-card">
        <Table>
          <TableHeader><TableRow><TableHead>User</TableHead><TableHead>Role</TableHead><TableHead>Status</TableHead><TableHead>Joined</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
          <TableBody>
            {rows.map(({ u, vs, listings }) => (
              <TableRow key={u.id}>
                <TableCell><span className="block font-medium">{u.name}</span><span className="text-xs text-muted-foreground">{u.email}{u.phone ? ` · +${u.phone}` : ""}</span></TableCell>
                <TableCell><Badge variant="blue" className="capitalize">{u.role}</Badge>{u.role === "landlord" && <div className="mt-1 flex items-center gap-1"><VerificationBadge status={vs ?? "unverified"} compact /><span className="text-xs text-muted-foreground">{listings} listings</span></div>}</TableCell>
                <TableCell>{u.status === "active" ? <Badge>Active</Badge> : <Badge variant="red" title={u.suspendedReason ?? ""}>Suspended</Badge>}</TableCell>
                <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{formatDate(u.createdAt)}<br />Last login: {u.lastLoginAt ? formatDate(u.lastLoginAt) : "—"}</TableCell>
                <TableCell className="text-right">
                  {u.role !== "admin" && (
                    <div className="flex justify-end gap-2">
                      {u.status === "active" ? (
                        <NoteAction action={setUserStatusAction.bind(null, u.id, "suspended")} label="Suspend" variant="destructive" title={`Suspend ${u.name}`} description="They will be signed out and their listings hidden." required />
                      ) : (
                        <NoteAction action={setUserStatusAction.bind(null, u.id, "active")} label="Reactivate" variant="outline" title={`Reactivate ${u.name}`} noteLabel="Note (optional)" />
                      )}
                      {vs === "verified" && <NoteAction action={revokeVerificationAction.bind(null, u.id)} label="Revoke badge" variant="outline" title="Revoke verification" required />}
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {!rows.length && <TableRow><TableCell colSpan={5} className="py-10 text-center text-muted-foreground">No users found.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
