import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ArrowLeft } from "lucide-react";
import { EnquiryThread } from "@/components/enquiries/thread";
import { requireRole } from "@/server/session";
import { getEnquiry } from "@/server/queries/dashboard";

export default async function StudentEnquiry({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireRole("student");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const row = await getEnquiry(id);
  if (!row || row.e.studentId !== me.id) notFound();
  return (
    <>
      <Link href="/student/enquiries" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> All enquiries</Link>
      <EnquiryThread enquiry={row.e} meId={me.id} property={{ slug: row.slug, title: row.title }} />
    </>
  );
}
