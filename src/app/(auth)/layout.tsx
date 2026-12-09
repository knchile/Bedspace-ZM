import Link from "next/link";
import { BadgeCheck, ShieldCheck, Smartphone } from "lucide-react";
import { Logo } from "@/components/brand/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <Logo />
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md animate-fade-up">{children}</div>
        </div>
        <p className="text-center text-xs text-muted-foreground">
          <Link href="/terms" className="hover:underline">Terms</Link> · <Link href="/privacy" className="hover:underline">Privacy</Link> · © BedSpaceZM.com
        </p>
      </div>
      <div className="hero-pattern relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-end lg:p-14">
        <div className="absolute -right-20 top-20 size-80 rounded-full bg-brand-orange/25 blur-3xl" />
        <div className="relative text-white">
          <h2 className="text-4xl font-extrabold leading-tight">Find Your Student<br />Accommodation in Zambia</h2>
          <ul className="mt-8 grid gap-4 text-white/90">
            <li className="flex items-center gap-3"><ShieldCheck className="size-6 text-brand-orange" /> Manually verified landlords</li>
            <li className="flex items-center gap-3"><BadgeCheck className="size-6 text-brand-orange" /> Clear prices in Kwacha, no surprises</li>
            <li className="flex items-center gap-3"><Smartphone className="size-6 text-brand-orange" /> Built for your phone</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
