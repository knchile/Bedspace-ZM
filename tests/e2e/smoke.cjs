// Public + role page smoke test: every page must return expected status without server errors.
// Requires: demo data (npm run db:seed:demo), an admin created with ADMIN_EMAIL=admin@bedspacezm.test ADMIN_PASSWORD=AdminPass12345,
// PAYMENT_PROVIDER=mock, and `npm i -D playwright pg && npx playwright install chromium`. Run against `next start` (ALLOW_LOCAL_STORAGE=true).
const { chromium } = require("playwright");
const BASE = process.env.E2E_BASE_URL || "http://localhost:3000";
const PUBLIC = ["/", "/search", "/search?town=Lusaka&wifi=1&sort=price_asc", "/search?institution=unza&category=hostel&minPrice=500&maxPrice=3000&verified=1", "/accommodation",
  "/accommodation/in/lusaka", "/accommodation/near/unza", "/accommodation/type/student-hostels", "/how-it-works", "/faq", "/about", "/contact", "/privacy", "/terms", "/safety", "/pricing",
  "/list-your-property", "/login", "/register", "/sitemap.xml", "/robots.txt", "/opengraph-image", "/manifest.webmanifest",
  "/property/modern-self-contained-rooms-near-unza-great-east-road-campus-demo0"];
const NOTFOUND = ["/accommodation/in/atlantis", "/accommodation/near/zibsip-nonexistent", "/property/nope", "/landlords/not-a-uuid", "/accommodation/type/castles"];
const ROLE = {
  student: ["/student", "/student/favourites", "/student/enquiries", "/student/bookings", "/student/payments", "/student/profile", "/notifications", "/account"],
  landlord: ["/landlord", "/landlord/properties", "/landlord/properties/new", "/landlord/enquiries", "/landlord/bookings", "/landlord/payments", "/landlord/verification", "/landlord/profile"],
  admin: ["/admin", "/admin/verifications", "/admin/properties", "/admin/reports", "/admin/reports?tab=reviews", "/admin/users", "/admin/bookings", "/admin/bookings?tab=enquiries", "/admin/payments", "/admin/institutions", "/admin/institutions/new", "/admin/analytics", "/admin/settings", "/admin/audit-log", "/api/admin/export?type=payments"],
};
const CREDS = { student: ["student@demo.bedspacezm.com", "Demo12345"], landlord: ["landlord@demo.bedspacezm.com", "Demo12345"], admin: ["admin@bedspacezm.test", "AdminPass12345"] };
let fails = 0;
const check = (cond, msg) => { console.log(`${cond ? "PASS" : "FAIL"} ${msg}`); if (!cond) fails++; };

async function login(browser, role) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(BASE + "/login");
  await page.fill('input[name="email"]', CREDS[role][0]);
  await page.fill('input[name="password"]', CREDS[role][1]);
  await Promise.all([page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 15000 }), page.click('button[type="submit"]')]);
  return { ctx, page };
}

(async () => {
  const browser = await chromium.launch();
  const anon = await browser.newContext();
  for (const p of PUBLIC) { const r = await anon.request.get(BASE + p); check(r.status() === 200, `${r.status()} ${p}`); }
  for (const p of NOTFOUND) { const r = await anon.request.get(BASE + p); check(r.status() === 404, `${r.status()} (want 404) ${p}`); }
  // Protected pages redirect anonymous users to login
  for (const p of ["/student", "/landlord", "/admin", "/api/admin/export?type=users"]) {
    const r = await anon.request.get(BASE + p, { maxRedirects: 0 });
    check([302, 303, 307, 403].includes(r.status()), `${r.status()} anon blocked ${p}`);
  }
  // Property page must not leak landlord phone to anonymous viewers
  const html = await (await anon.request.get(BASE + PUBLIC.at(-1))).text();
  check(!html.includes("260971000001"), "anon property page hides landlord contact");
  for (const role of ["student", "landlord", "admin"]) {
    const { ctx } = await login(browser, role);
    for (const p of ROLE[role]) { const r = await ctx.request.get(BASE + p); check(r.status() === 200, `${role} ${r.status()} ${p}`); }
    // cross-role access must be denied
    const other = role === "admin" ? "/student" : "/admin";
    const r = await ctx.request.get(BASE + other, { maxRedirects: 0 });
    check(r.status() !== 200, `${role} denied ${other} (${r.status()})`);
    if (role === "student") {
      const h = await (await ctx.request.get(BASE + PUBLIC.at(-1))).text();
      check(h.includes("260971000001"), "signed-in student sees landlord contact");
    }
    await ctx.close();
  }
  await browser.close();
  console.log(fails ? `\n${fails} FAILURES` : "\nALL PASSED");
  process.exit(fails ? 1 : 0);
})();
