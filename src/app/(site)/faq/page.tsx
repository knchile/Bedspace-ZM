import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown } from "lucide-react";

export const metadata: Metadata = { title: "Frequently asked questions", description: "Answers to common questions from students and landlords using BedSpaceZM.", alternates: { canonical: "/faq" } };

const FAQS: { group: string; items: [string, string][] }[] = [
  { group: "Students", items: [
    ["Is BedSpaceZM free for students?", "Searching, saving favourites and messaging landlords is free. If a booking fee is enabled, it is shown clearly before you confirm a booking — it is a platform service fee, not rent."],
    ["Do I pay rent through BedSpaceZM?", "No. Rent and deposits are always agreed and paid directly between you and the landlord. Never pay rent before viewing the room and meeting the landlord."],
    ["What does the Verified badge mean?", "Our team manually reviewed the landlord's national ID (NRC/passport) and proof of ownership or authority to let the property. Uploading documents alone does not earn the badge."],
    ["How do I book a room?", "Open a listing, choose “Request booking”, pick your move-in date and send. When the landlord accepts, a room is reserved for you; confirm the booking (and pay any booking fee) before the deadline shown."],
    ["Can I cancel a booking?", "Yes, from your Bookings page. Cancelling releases the room to other students. Platform fees already paid are handled under our Terms."],
    ["How do I report a suspicious listing?", "Use the “Report” link on the listing page. Our moderators review every report."],
  ]},
  { group: "Landlords", items: [
    ["How do I list my property?", "Create a free landlord account, add your property with photos and details, then submit it for review. Most listings are reviewed within 1–2 working days."],
    ["How do I get verified?", "Go to Dashboard → Verification and upload your NRC or passport plus proof of ownership (title deed, lease, council document or utility bill). Documents are stored privately and only viewed by administrators."],
    ["What does it cost?", "See our Pricing page for current platform fees. Fees are configured by BedSpaceZM and shown before any payment."],
    ["How do students contact me?", "Signed-in students can send in-app enquiries, call or WhatsApp the number on your profile. Your number is never shown to anonymous visitors."],
  ]},
  { group: "Payments", items: [
    ["Which payment methods are supported?", "Mobile money (Airtel Money, MTN MoMo, Zamtel Kwacha) and, where enabled, card payments, processed by our licensed payment partner Lipila."],
    ["My payment is still processing — what now?", "Approve the prompt on your phone. Your payment is only confirmed once our payment partner verifies it, which can take a few minutes. You can refresh the status from the payment page."],
  ]},
];

export default function FAQ() {
  const ld = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQS.flatMap((g) => g.items.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } }))) };
  return (
    <div className="container-page max-w-3xl py-10 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <h1 className="text-3xl font-extrabold sm:text-4xl">Frequently asked questions</h1>
      {FAQS.map((g) => (
        <section key={g.group} className="mt-8">
          <h2 className="text-lg font-bold">{g.group}</h2>
          <div className="mt-3 grid gap-2">
            {g.items.map(([q, a]) => (
              <details key={q} className="group rounded-2xl border bg-white p-4 shadow-card">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold">{q}<ChevronDown className="size-4 shrink-0 transition group-open:rotate-180" /></summary>
                <p className="mt-2 text-sm text-muted-foreground">{a}</p>
              </details>
            ))}
          </div>
        </section>
      ))}
      <p className="mt-10 text-sm text-muted-foreground">Still need help? <Link href="/contact" className="font-semibold text-brand-blue hover:underline">Contact us</Link>.</p>
    </div>
  );
}
