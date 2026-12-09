import type { Metadata } from "next";
import { ContentPage } from "@/components/site/content-page";

export const metadata: Metadata = { title: "About us", description: "BedSpaceZM helps Zambian students find safe, affordable accommodation near their university or college.", alternates: { canonical: "/about" } };

export default function About() {
  return (
    <ContentPage title="About BedSpaceZM" intro="Helping students across Zambia find safe, affordable places to live and study.">
      <p>Every intake, thousands of students arrive in Lusaka, Kitwe, Kabwe, Livingstone and other university towns looking for somewhere to stay. Too often that search happens through word of mouth, crowded notice boards and unverified social media posts — and too many students lose money to fake listings.</p>
      <p>BedSpaceZM is a dedicated marketplace for student accommodation. Students can compare rooms by price, distance and amenities, and landlords get a professional way to reach tenants.</p>
      <h2>What we stand for</h2>
      <ul>
        <li><strong>Trust.</strong> Landlord verification is reviewed manually by our team. Listings are moderated and every report is investigated.</li>
        <li><strong>Transparency.</strong> Clear prices, real photos and honest information about water, electricity and Wi‑Fi.</li>
        <li><strong>Privacy.</strong> Identity documents are stored privately and only seen by authorised administrators.</li>
        <li><strong>No rent handling.</strong> We never collect or hold rent. Any platform fee is shown upfront.</li>
      </ul>
      <p>BedSpaceZM is built in Zambia by Ntangi Technologies.</p>
    </ContentPage>
  );
}
