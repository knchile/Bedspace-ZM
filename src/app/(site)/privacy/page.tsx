import type { Metadata } from "next";
import { ContentPage } from "@/components/site/content-page";
import { SITE } from "@/lib/constants";

export const metadata: Metadata = { title: "Privacy policy", description: "How BedSpaceZM collects, uses and protects your personal data.", alternates: { canonical: "/privacy" } };

export default function Privacy() {
  return (
    <ContentPage title="Privacy policy" updated="December 2026">
      <p>This policy explains how BedSpaceZM (“we”) handles personal data, in line with the Data Protection Act No. 3 of 2021 of Zambia.</p>
      <h2>Data we collect</h2>
      <ul>
        <li><strong>Account data:</strong> name, email, phone number, role, and for students your institution and programme.</li>
        <li><strong>Landlord verification data:</strong> identity documents and proof of ownership you upload. These are stored in private storage, are never public, and are only accessible to authorised administrators. Each access is logged.</li>
        <li><strong>Listing data:</strong> property details and photos landlords publish.</li>
        <li><strong>Transaction data:</strong> platform-fee payment references, amounts, status and the mobile number used. We never see or store your mobile money PIN or full card details — these are handled by our payment partner.</li>
        <li><strong>Usage data:</strong> enquiries, bookings, favourites, notifications, and security logs (such as IP addresses for rate limiting and fraud prevention).</li>
      </ul>
      <h2>How we use it</h2>
      <ul>
        <li>To run the marketplace: show listings, connect students and landlords, process bookings and platform fees.</li>
        <li>To keep the platform safe: verify landlords, moderate listings, investigate reports and prevent fraud.</li>
        <li>To send service notifications about your account, bookings and payments.</li>
      </ul>
      <h2>Sharing</h2>
      <p>A landlord's phone number and WhatsApp are shown only to signed-in students. When you send an enquiry or booking request, the landlord sees your name and the details you provide. We share payment data with our payment processor only as needed to complete a transaction. We do not sell personal data.</p>
      <h2>Retention and your rights</h2>
      <p>We keep data for as long as your account is active and as required for legal, accounting and dispute purposes. You may request access to, correction of, or deletion of your personal data by contacting <a href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a>.</p>
      <h2>Security</h2>
      <p>Passwords are hashed, connections are encrypted, access is role-based and sensitive actions are audit-logged.</p>
    </ContentPage>
  );
}
