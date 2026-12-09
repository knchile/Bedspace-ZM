import { eq } from "drizzle-orm";
import { db } from "@/db";
import { landlordProfiles } from "@/db/schema";
import { PageHeader } from "@/components/common/page-header";
import { requireRole } from "@/server/session";
import { LandlordProfileForm } from "./profile-form";

export default async function LandlordProfilePage() {
  const me = await requireRole("landlord");
  const [p] = await db.select().from(landlordProfiles).where(eq(landlordProfiles.userId, me.id));
  const local = (n?: string | null) => (n ? `0${n.slice(3)}` : "");
  return (
    <>
      <PageHeader title="Landlord profile" description="Shown on your public landlord page and listings." />
      <LandlordProfileForm d={{ name: me.name, phone: local(me.phone), whatsapp: local(p?.whatsapp), businessName: p?.businessName ?? "", province: p?.province ?? "", town: p?.town ?? "", bio: p?.bio ?? "" }} />
    </>
  );
}
