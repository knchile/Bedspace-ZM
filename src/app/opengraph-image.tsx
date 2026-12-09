import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const alt = "BedSpaceZM — Find Your Student Accommodation in Zambia";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OG() {
  const logo = await readFile(join(process.cwd(), "public/brand/icon-192.png"));
  const src = `data:image/png;base64,${logo.toString("base64")}`;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "linear-gradient(135deg,#159447 0%,#1455A0 100%)", color: "white", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} width={110} height={110} style={{ borderRadius: 24, background: "white" }} alt="" />
          <div style={{ fontSize: 72, fontWeight: 800 }}>BedSpaceZM</div>
        </div>
        <div style={{ marginTop: 40, fontSize: 52, fontWeight: 700, lineHeight: 1.15 }}>Find Your Student Accommodation in Zambia</div>
        <div style={{ marginTop: 24, fontSize: 30, color: "#FFD8B0" }}>Hostels · Rooms · Bedsitters · Boarding houses — near your campus</div>
      </div>
    ),
    size,
  );
}
