import Link from "next/link";
import Image from "next/image";
import { Mail, MapPin, Phone, MessageCircle } from "lucide-react";
import { getSettings } from "@/server/settings";
import { whatsappLink } from "@/lib/utils";

export async function SiteFooter() {
  const s = await getSettings();
  const cols = [
    { title: "Students", links: [["/search", "Search accommodation"], ["/accommodation", "Browse locations"], ["/how-it-works", "How it works"], ["/safety", "Safety tips"], ["/register?role=student", "Create student account"]] },
    { title: "Landlords", links: [["/list-your-property", "List your property"], ["/register?role=landlord", "Landlord sign up"], ["/how-it-works#landlords", "Verification process"], ["/pricing", "Fees & charges"]] },
    { title: "Company", links: [["/about", "About BedSpaceZM"], ["/contact", "Contact us"], ["/faq", "FAQs"], ["/privacy", "Privacy policy"], ["/terms", "Terms of use"]] },
  ];
  return (
    <footer className="mt-auto bg-[#0b2a4f] text-white/80">
      <div className="container-page grid gap-10 py-14 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="max-w-sm">
          <div className="inline-flex rounded-2xl bg-white px-4 py-3">
            <Image src="/brand/logo.webp" alt="BedSpaceZM.com" width={977} height={178} className="h-8 w-auto" />
          </div>
          <p className="mt-5 text-sm leading-relaxed">Find your student accommodation in Zambia. Search verified hostels, boarding houses, bedsitters and self-contained rooms near your university or college.</p>
          <ul className="mt-6 grid gap-2.5 text-sm">
            <li><a href={`mailto:${s.contactEmail}`} className="inline-flex items-center gap-2 hover:text-white"><Mail className="size-4 text-brand-orange" />{s.contactEmail}</a></li>
            <li><a href={`tel:+${s.contactPhone}`} className="inline-flex items-center gap-2 hover:text-white"><Phone className="size-4 text-brand-orange" />+{s.contactPhone}</a></li>
            <li><a href={whatsappLink(s.whatsappNumber, "Hello BedSpaceZM")} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-white"><MessageCircle className="size-4 text-brand-orange" />WhatsApp support</a></li>
            <li className="inline-flex items-center gap-2"><MapPin className="size-4 text-brand-orange" />Lusaka, Zambia</li>
          </ul>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">{c.title}</h3>
            <ul className="mt-4 grid gap-2.5 text-sm">
              {c.links.map(([href, label]) => (
                <li key={href}><Link href={href} className="hover:text-white">{label}</Link></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-6 text-xs text-white/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} BedSpaceZM.com. All rights reserved.</p>
          <p>Built for students in Zambia 🇿🇲</p>
        </div>
      </div>
    </footer>
  );
}
