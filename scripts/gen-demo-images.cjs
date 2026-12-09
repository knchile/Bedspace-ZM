// Generates simple illustrated room images for DEMO listings (no stock photos needed).
const sharp = require("sharp");
const palettes = [
  ["#f3e9dc", "#d8c3a5", "#1455a0", "#f28c28"],
  ["#e8f1f8", "#b9d3ea", "#159447", "#f28c28"],
  ["#f6efe6", "#e2cfb6", "#8a4f2a", "#1455a0"],
  ["#eef4ea", "#c9dcbf", "#1455a0", "#e05d44"],
  ["#f2eef7", "#d6cde6", "#159447", "#f2b84b"],
  ["#fbf3e4", "#eed9b0", "#0e3f78", "#159447"],
  ["#e9eef3", "#c4ced9", "#b4532a", "#159447"],
  ["#f5ece8", "#e4cbc0", "#1455a0", "#159447"],
];
function svg([wall, floor, bed, accent], i) {
  const w = 1200, h = 900;
  const win = i % 2 === 0 ? 760 : 180;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ec5ff"/><stop offset="1" stop-color="#dff0ff"/></linearGradient>
  <linearGradient id="fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${floor}"/><stop offset="1" stop-color="#a88b6a"/></linearGradient></defs>
  <rect width="${w}" height="${h}" fill="${wall}"/>
  <rect y="620" width="${w}" height="280" fill="url(#fl)"/>
  <rect x="${win}" y="140" width="260" height="230" rx="8" fill="url(#sky)" stroke="#ffffff" stroke-width="14"/>
  <line x1="${win + 130}" y1="140" x2="${win + 130}" y2="370" stroke="#fff" stroke-width="10"/>
  <circle cx="${win + 200}" cy="200" r="28" fill="#ffd66b"/>
  <rect x="${win - 20}" y="130" width="40" height="270" rx="6" fill="${accent}" opacity="0.85"/>
  <rect x="${win + 240}" y="130" width="40" height="270" rx="6" fill="${accent}" opacity="0.85"/>
  <rect x="${i % 2 === 0 ? 120 : 640}" y="470" width="460" height="190" rx="18" fill="${bed}"/>
  <rect x="${i % 2 === 0 ? 120 : 640}" y="430" width="460" height="70" rx="18" fill="#ffffff"/>
  <rect x="${i % 2 === 0 ? 150 : 670}" y="400" width="120" height="60" rx="20" fill="#f5f7fa"/>
  <rect x="${i % 2 === 0 ? 100 : 620}" y="380" width="24" height="290" rx="6" fill="#6b4a2e"/>
  <rect x="${i % 2 === 0 ? 860 : 160}" y="470" width="220" height="16" rx="6" fill="#6b4a2e"/>
  <rect x="${i % 2 === 0 ? 880 : 180}" y="486" width="14" height="150" fill="#6b4a2e"/>
  <rect x="${i % 2 === 0 ? 1046 : 346}" y="486" width="14" height="150" fill="#6b4a2e"/>
  <rect x="${i % 2 === 0 ? 900 : 200}" y="420" width="70" height="50" rx="6" fill="#0f1c2e"/>
  <rect x="${i % 2 === 0 ? 990 : 290}" y="440" width="50" height="30" rx="4" fill="${accent}"/>
  <ellipse cx="${w / 2}" cy="800" rx="360" ry="50" fill="#ffffff" opacity="0.25"/>
  </svg>`;
}
(async () => {
  for (let i = 0; i < palettes.length; i++) {
    await sharp(Buffer.from(svg(palettes[i], i))).webp({ quality: 80 }).toFile(`public/demo/room-${i + 1}.webp`);
  }
  console.log("generated", palettes.length);
})();
