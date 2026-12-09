import type { Metadata } from "next";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { ContentPage } from "@/components/site/content-page";
import { getSettings } from "@/server/settings";
import { whatsappLink } from "@/lib/utils";

export const metadata: Metadata = { title: "Contact us", description: "Get in touch with the BedSpaceZM support team.", alternates: { canonical: "/contact" } };

export default async function Contact() {
  const s = await getSettings();
  const items = [
    { icon: Mail, label: "Email", value: s.contactEmail, href: `mailto:${s.contactEmail}` },
    { icon: Phone, label: "Phone", value: `+${s.contactPhone}`, href: `tel:+${s.contactPhone}` },
    { icon: MessageCircle, label: "WhatsApp", value: `+${s.whatsappNumber}`, href: whatsappLink(s.whatsappNumber, "Hello BedSpaceZM, I need help with…") },
  ];
  return (
    <ContentPage title="Contact us" intro="We're here to help students and landlords, Monday to Friday, 08:00–17:00.">
      <div className="grid gap-3 sm:grid-cols-3">
        {items.map((i) => (
          <a key={i.label} href={i.href} target={i.label === "WhatsApp" ? "_blank" : undefined} rel="noopener noreferrer" className="rounded-2xl border bg-white p-5 no-underline shadow-card hover:border-brand-green">
            <i.icon className="size-6 text-brand-green" /><p className="mt-2 text-sm text-muted-foreground">{i.label}</p><p className="font-semibold text-foreground">{i.value}</p>
          </a>
        ))}
      </div>
      <h2>Reporting a listing or user</h2>
      <p>For safety concerns about a specific listing, please use the “Report” link on the listing page so our moderators get the full context. In an emergency, contact the Zambia Police.</p>
    </ContentPage>
  );
}
