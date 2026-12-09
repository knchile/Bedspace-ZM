import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { payments } from "@/db/schema";
import { PageHeader } from "@/components/common/page-header";
import { PaymentsTable } from "@/components/payments/payments-table";
import { requireRole } from "@/server/session";

export default async function StudentPayments() {
  const me = await requireRole("student");
  const rows = await db.select().from(payments).where(eq(payments.userId, me.id)).orderBy(desc(payments.createdAt)).limit(200);
  return (
    <>
      <PageHeader title="Payment history" description="Booking fees and other payments made through BedSpaceZM." />
      <PaymentsTable rows={rows} />
    </>
  );
}
