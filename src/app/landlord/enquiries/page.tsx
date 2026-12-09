import { eq } from "drizzle-orm";
import { enquiries } from "@/db/schema";
import { PageHeader } from "@/components/common/page-header";
import { EnquiryList } from "@/components/enquiries/enquiry-list";
import { requireRole } from "@/server/session";
import { listEnquiries } from "@/server/queries/dashboard";

export default async function LandlordEnquiries() {
  const me = await requireRole("landlord");
  const rows = await listEnquiries(eq(enquiries.landlordId, me.id), "student");
  return (
    <>
      <PageHeader title="Enquiries" description="Questions from students about your properties." />
      <EnquiryList rows={rows} base="/landlord/enquiries" emptyText="When students message you about a listing, conversations appear here." />
    </>
  );
}
