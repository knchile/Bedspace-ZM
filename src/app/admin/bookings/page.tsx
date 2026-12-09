import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { bookings, enquiries, properties, users } from "@/db/schema";
import { PageHeader } from "@/components/common/page-header";
import { BookingStatusBadge } from "@/components/common/status-badge";
import { Badge } from "@/components/ui/badge";
import { TabLinks } from "@/components/ui/tabs-links";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ActionButton } from "@/components/forms/action-button";
import { adminCancelBookingAction } from "@/server/actions/admin";
import { formatDate } from "@/lib/utils";

export default async function AdminBookings({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const tab = (await searchParams).tab === "enquiries" ? "enquiries" : "bookings";
  const student = alias(users, "student");
  const landlord = alias(users, "landlord");
  const tabs = <div className="mb-5"><TabLinks active={tab} tabs={[{ key: "bookings", href: "?tab=bookings", label: "Bookings" }, { key: "enquiries", href: "?tab=enquiries", label: "Enquiries" }]} /></div>;

  if (tab === "enquiries") {
    const rows = await db
      .select({ e: enquiries, title: properties.title, slug: properties.slug, student: student.name, landlord: landlord.name, msgs: sql<number>`(select count(*)::int from enquiry_messages m where m.enquiry_id = ${enquiries.id})` })
      .from(enquiries)
      .innerJoin(properties, eq(properties.id, enquiries.propertyId))
      .innerJoin(student, eq(student.id, enquiries.studentId))
      .innerJoin(landlord, eq(landlord.id, enquiries.landlordId))
      .orderBy(desc(enquiries.lastMessageAt))
      .limit(200);
    return (
      <>
        <PageHeader title="Bookings & enquiries" description="Platform-wide overview. Message contents stay private between student and landlord." />
        {tabs}
        <div className="overflow-hidden rounded-2xl border bg-white shadow-card">
          <Table>
            <TableHeader><TableRow><TableHead>Property</TableHead><TableHead>Student</TableHead><TableHead>Landlord</TableHead><TableHead>Messages</TableHead><TableHead>Status</TableHead><TableHead>Last activity</TableHead></TableRow></TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.e.id}>
                  <TableCell><Link href={`/property/${r.slug}`} className="text-brand-blue hover:underline">{r.title}</Link></TableCell>
                  <TableCell>{r.student}</TableCell><TableCell>{r.landlord}</TableCell><TableCell>{r.msgs}</TableCell>
                  <TableCell><Badge variant="gray" className="capitalize">{r.e.status}</Badge></TableCell>
                  <TableCell className="text-xs text-muted-foreground">{formatDate(r.e.lastMessageAt, true)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </>
    );
  }

  const rows = await db
    .select({ b: bookings, title: properties.title, slug: properties.slug, student: student.name, landlord: landlord.name })
    .from(bookings)
    .innerJoin(properties, eq(properties.id, bookings.propertyId))
    .innerJoin(student, eq(student.id, bookings.studentId))
    .innerJoin(landlord, eq(landlord.id, bookings.landlordId))
    .orderBy(desc(bookings.createdAt))
    .limit(200);
  return (
    <>
      <PageHeader title="Bookings & enquiries" description="Monitor booking activity and intervene when needed." />
      {tabs}
      <div className="overflow-hidden rounded-2xl border bg-white shadow-card">
        <Table>
          <TableHeader><TableRow><TableHead>Ref</TableHead><TableHead>Property</TableHead><TableHead>Student</TableHead><TableHead>Landlord</TableHead><TableHead>Move-in</TableHead><TableHead>Status</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.b.id}>
                <TableCell className="font-mono text-xs">{r.b.reference}</TableCell>
                <TableCell><Link href={`/property/${r.slug}`} className="text-brand-blue hover:underline">{r.title}</Link></TableCell>
                <TableCell>{r.student}</TableCell><TableCell>{r.landlord}</TableCell>
                <TableCell className="whitespace-nowrap">{formatDate(r.b.moveInDate)}</TableCell>
                <TableCell><BookingStatusBadge status={r.b.status} /></TableCell>
                <TableCell>{!["cancelled", "rejected"].includes(r.b.status) && <ActionButton action={adminCancelBookingAction.bind(null, r.b.id)} size="sm" variant="ghost" confirm="Cancel this booking as administrator?">Cancel</ActionButton>}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
