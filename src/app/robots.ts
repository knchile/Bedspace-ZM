import type { MetadataRoute } from "next";
import { SITE } from "@/lib/constants";

export default function robots(): MetadataRoute.Robots {
  const isProd = process.env.VERCEL_ENV ? process.env.VERCEL_ENV === "production" : process.env.NODE_ENV === "production";
  if (!isProd) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/landlord", "/student", "/account", "/notifications", "/pay/", "/dashboard", "/search?"] },
    sitemap: `${SITE.url}/sitemap.xml`,
    host: SITE.url,
  };
}
