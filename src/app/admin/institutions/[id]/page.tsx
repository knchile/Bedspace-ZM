import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { institutions } from "@/db/schema";
import { PageHeader } from "@/components/common/page-header";
import { saveInstitutionAction } from "@/server/actions/admin";
import { InstitutionForm } from "../institution-form";

export default async function EditInstitution({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [i] = await db.select().from(institutions).where(eq(institutions.id, id));
  if (!i) notFound();
  return (
    <>
      <PageHeader title={`Edit ${i.shortName ?? i.name}`} description={`URL slug: ${i.slug} (fixed to keep links stable)`} />
      <InstitutionForm action={saveInstitutionAction.bind(null, i.id)} initial={i} />
    </>
  );
}
