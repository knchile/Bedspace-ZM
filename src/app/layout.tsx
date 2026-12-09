import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "sonner";
import { SITE } from "@/lib/constants";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });

// Pages depend on the signed-in user and live database data, so render per request.
// This also keeps `next build` independent of database access.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name} – ${SITE.tagline}`, template: `%s | ${SITE.name}` },
  description: SITE.description,
  applicationName: SITE.domain,
  keywords: ["student accommodation Zambia", "boarding houses Lusaka", "UNZA accommodation", "CBU hostels", "bedsitters Lusaka", "student hostels Zambia"],
  openGraph: { type: "website", siteName: SITE.domain, locale: "en_ZM", url: SITE.url, title: `${SITE.name} – ${SITE.tagline}`, description: SITE.description },
  twitter: { card: "summary_large_image" },
  manifest: "/manifest.webmanifest",
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#1455A0",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-ZM" className={jakarta.variable}>
      <body className="min-h-dvh bg-white font-sans">
        {children}
        <Toaster position="top-center" richColors closeButton />
      </body>
    </html>
  );
}
