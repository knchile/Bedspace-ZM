import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { payments } from "@/db/schema";
import { PageHeader } from "@/components/common/page-header";
import { PaymentsTable } from "@/components/payments/payments-table";
import { requireRole } from "@/server/session";

export default async function LandlordPayments() {
  const me = await requireRole("landlord");
  const rows = await db.select().from(payments).where(eq(payments.userId, me.id)).orderBy(desc(payments.createdAt)).limit(200);
  return (
    <>
      <PageHeader title="Payment history" description="Listing and featured-listing fees paid to BedSpaceZM. Rent is paid to you directly by students." />
      <PaymentsTable rows={rows} />
    </>
  );
}
