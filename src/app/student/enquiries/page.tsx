import { eq } from "drizzle-orm";
import { enquiries } from "@/db/schema";
import { PageHeader } from "@/components/common/page-header";
import { EnquiryList } from "@/components/enquiries/enquiry-list";
import { requireRole } from "@/server/session";
import { listEnquiries } from "@/server/queries/dashboard";

export default async function StudentEnquiries() {
  const me = await requireRole("student");
  const rows = await listEnquiries(eq(enquiries.studentId, me.id), "landlord");
  return (
    <>
      <PageHeader title="Enquiries" description="Your conversations with landlords." />
      <EnquiryList rows={rows} base="/student/enquiries" emptyText="Send an enquiry from any property page to start a conversation." />
    </>
  );
}
