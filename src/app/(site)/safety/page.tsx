import type { Metadata } from "next";
import { ContentPage } from "@/components/site/content-page";

export const metadata: Metadata = { title: "Safety tips for students", description: "How to avoid accommodation scams and stay safe when renting as a student in Zambia.", alternates: { canonical: "/safety" } };

export default function Safety() {
  return (
    <ContentPage title="Stay safe when renting" intro="Simple steps that protect you from accommodation scams.">
      <h2>Before you pay anything</h2>
      <ul>
        <li><strong>Always view the room in person</strong> (or send someone you trust) before paying rent or a deposit.</li>
        <li>Prefer landlords with the <strong>Verified</strong> badge — our team has checked their ID and proof of ownership.</li>
        <li>Never pay rent to someone who says they are “away” and cannot show you the room.</li>
        <li>Be cautious of prices far below others in the same area.</li>
        <li>Ask for a written agreement and a receipt for every payment.</li>
      </ul>
      <h2>On BedSpaceZM</h2>
      <ul>
        <li>BedSpaceZM never asks you to pay rent through the platform. The only payments on BedSpaceZM are platform fees shown on our secure payment page.</li>
        <li>Our staff will never ask for your password or mobile money PIN.</li>
        <li>Keep conversations in BedSpaceZM enquiries where possible, so there is a record.</li>
      </ul>
      <h2>Report problems</h2>
      <p>If something feels wrong, use the Report button on the listing. We investigate every report and suspend fraudulent accounts.</p>
    </ContentPage>
  );
}
