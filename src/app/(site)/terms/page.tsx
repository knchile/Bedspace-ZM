import type { Metadata } from "next";
import { ContentPage } from "@/components/site/content-page";
import { SITE } from "@/lib/constants";

export const metadata: Metadata = { title: "Terms of service", description: "The terms that apply to using BedSpaceZM.", alternates: { canonical: "/terms" } };

export default function Terms() {
  return (
    <ContentPage title="Terms of service" updated="December 2026">
      <p>By creating an account or using BedSpaceZM you agree to these terms.</p>
      <h2>1. What BedSpaceZM is</h2>
      <p>BedSpaceZM is an online marketplace that lets landlords advertise student accommodation and lets students discover, enquire about and request to book it. We are not a party to any tenancy agreement between a student and a landlord, and we do not collect, hold or transfer rent or deposits.</p>
      <h2>2. Accounts</h2>
      <ul><li>You must give accurate information and keep your password secure.</li><li>We may suspend accounts that breach these terms, post misleading listings or attempt fraud.</li></ul>
      <h2>3. Landlords</h2>
      <ul>
        <li>You must have the right to let any property you list, and listing information and photos must be accurate and current.</li>
        <li>Verification is a manual check of documents you provide; it is not a guarantee of the property's condition.</li>
        <li>Listings are subject to moderation and may be rejected or removed.</li>
      </ul>
      <h2>4. Students</h2>
      <ul><li>View accommodation before paying rent. Use the reporting tools if anything seems wrong.</li><li>A booking on BedSpaceZM reserves a room subject to the landlord's acceptance and your confirmation; the tenancy itself is agreed directly with the landlord.</li></ul>
      <h2>5. Platform fees</h2>
      <p>We may charge platform fees (for example listing, featured-listing or booking fees). Any fee is displayed with its amount before payment. A fee-backed service activates only after our payment partner confirms the payment. Fees are for platform services and are generally non-refundable once the service has been delivered; if a payment is taken in error, contact us and we will investigate.</p>
      <h2>6. Liability</h2>
      <p>To the extent permitted by Zambian law, BedSpaceZM is not liable for disputes between students and landlords, or for loss arising from tenancy arrangements made outside the platform.</p>
      <h2>7. Contact</h2>
      <p>Questions about these terms: <a href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a>.</p>
    </ContentPage>
  );
}
