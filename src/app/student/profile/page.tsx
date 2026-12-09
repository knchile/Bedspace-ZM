import { eq } from "drizzle-orm";
import { db } from "@/db";
import { studentProfiles } from "@/db/schema";
import { PageHeader } from "@/components/common/page-header";
import { requireRole } from "@/server/session";
import { activeInstitutions } from "@/server/queries/properties";
import { StudentProfileForm } from "./profile-form";

export default async function StudentProfilePage() {
  const me = await requireRole("student");
  const [[profile], insts] = await Promise.all([db.select().from(studentProfiles).where(eq(studentProfiles.userId, me.id)), activeInstitutions()]);
  return (
    <>
      <PageHeader title="Student profile" description="Landlords see your name and institution when you send enquiries or bookings." />
      <StudentProfileForm
        defaults={{ name: me.name, phone: me.phone ? `0${me.phone.slice(3)}` : "", whatsapp: profile?.whatsapp ? `0${profile.whatsapp.slice(3)}` : "", institutionId: profile?.institutionId ?? "", programme: profile?.programme ?? "", yearOfStudy: profile?.yearOfStudy?.toString() ?? "", gender: profile?.gender ?? "", bio: profile?.bio ?? "" }}
        institutions={insts.map((i) => ({ id: i.id, label: i.shortName ? `${i.shortName} – ${i.name}` : i.name }))}
      />
    </>
  );
}
