import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { ArrowLeft, GraduationCap } from "lucide-react";
import { db } from "@/db";
import { institutions, studentProfiles, users } from "@/db/schema";
import { EnquiryThread } from "@/components/enquiries/thread";
import { requireRole } from "@/server/session";
import { getEnquiry } from "@/server/queries/dashboard";

export default async function LandlordEnquiry({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireRole("landlord");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const row = await getEnquiry(id);
  if (!row || row.e.landlordId !== me.id) notFound();
  const [student] = await db
    .select({ name: users.name, inst: institutions.name, programme: studentProfiles.programme, year: studentProfiles.yearOfStudy })
    .from(users)
    .leftJoin(studentProfiles, eq(studentProfiles.userId, users.id))
    .leftJoin(institutions, eq(institutions.id, studentProfiles.institutionId))
    .where(eq(users.id, row.e.studentId));
  return (
    <>
      <Link href="/landlord/enquiries" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> All enquiries</Link>
      {student && (
        <div className="mb-3 flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm shadow-card">
          <GraduationCap className="size-5 text-brand-green" />
          <span><strong>{student.name}</strong>{student.inst ? ` · ${student.inst}` : ""}{student.programme ? ` · ${student.programme}` : ""}{student.year ? ` · Year ${student.year}` : ""}</span>
        </div>
      )}
      <EnquiryThread enquiry={row.e} meId={me.id} property={{ slug: row.slug, title: row.title }} />
    </>
  );
}
