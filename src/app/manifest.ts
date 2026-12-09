import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BedSpaceZM – Student Accommodation in Zambia",
    short_name: "BedSpaceZM",
    description: "Find affordable, safe and verified student accommodation in Zambia.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#1455A0",
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
