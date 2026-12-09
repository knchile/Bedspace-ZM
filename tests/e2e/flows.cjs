// End-to-end business flows against a running server + local Postgres.
// Requires: demo data (npm run db:seed:demo), an admin created with ADMIN_EMAIL=admin@bedspacezm.test ADMIN_PASSWORD=AdminPass12345,
// PAYMENT_PROVIDER=mock, and `npm i -D playwright pg && npx playwright install chromium`. Run against `next start` (ALLOW_LOCAL_STORAGE=true).
const { chromium } = require("playwright");
const { Client } = require("pg");
const crypto = require("crypto");
const fs = require("fs");
const BASE = process.env.E2E_BASE_URL || "http://localhost:3000";
const ROOT = process.cwd();
const env = Object.fromEntries(fs.readFileSync(ROOT + "/.env", "utf8").split("\n").filter((l) => l.includes("=") && !l.startsWith("#")).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).replace(/^"|"$/g, "")]));
const db = new Client({ connectionString: env.DATABASE_URL });
let fails = 0;
const check = (c, m) => { console.log(`${c ? "PASS" : "FAIL"} ${m}`); if (!c) fails++; };
const q = async (s, p = []) => (await db.query(s, p)).rows;
const stamp = Date.now().toString(36);
const SLUG = "modern-self-contained-rooms-near-unza-great-east-road-campus-demo0";

async function newPage(browser) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  page.on("dialog", (d) => d.accept());
  page.on("pageerror", (e) => { console.log("PAGEERROR", e.message); fails++; });
  return page;
}
async function login(browser, email, password) {
  const page = await newPage(browser);
  await page.goto(BASE + "/login");
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await Promise.all([page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 15000 }), page.click('button[type="submit"]')]);
  return page;
}
async function register(browser, role, email) {
  const page = await newPage(browser);
  await page.goto(`${BASE}/register?role=${role}`);
  await page.fill('input[name="name"]', role === "student" ? "Test Student" : "Test Landlord");
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="phone"]', role === "student" ? "0977123456" : "0966123456");
  await page.fill('input[name="password"]', "TestPass123!");
  await page.fill('input[name="confirmPassword"]', "TestPass123!");
  await page.check('input[name="acceptTerms"]');
  await Promise.all([page.waitForURL((u) => u.pathname.startsWith("/" + role), { timeout: 20000, waitUntil: "commit" }), page.click('button[type="submit"]')]);
  return page;
}
const toast = (page, re) => page.getByText(re).first().waitFor({ timeout: 15000 }).then(() => true, () => false);

(async () => {
  await db.connect();
  const browser = await chromium.launch();
  // Reset prior test state for the demo student on this property
  await q(`update bookings set status='cancelled' where student_id=(select id from users where email='student@demo.bedspacezm.com') and status not in ('cancelled','rejected','confirmed')`);
  await q(`update properties set available_rooms=greatest(available_rooms,3) where slug=$1`, [SLUG]);

  /* 1. Registration */
  const stEmail = `e2e.student.${stamp}@example.com`;
  const st = await register(browser, "student", stEmail);
  check(st.url().includes("/student"), "student registration → student dashboard");
  const [stu] = await q(`select id, role, password_hash from users where email=$1`, [stEmail]);
  check(stu && stu.role === "student" && stu.password_hash.startsWith("$2"), "student stored with bcrypt hash");

  /* 2. Favourite + enquiry */
  await st.goto(`${BASE}/property/${SLUG}`);
  await st.getByRole("button", { name: /save|favourite/i }).first().click();
  await st.waitForTimeout(1500);
  check((await q(`select 1 from favourites where user_id=$1`, [stu.id])).length === 1, "favourite saved");
  await st.getByRole("button", { name: /send enquiry/i }).first().click();
  await st.fill('textarea[name="message"]', "Hello, is the room still available for January intake?");
  await st.getByRole("button", { name: "Send message" }).click();
  await st.waitForURL(/\/student\/enquiries\//, { timeout: 15000 }).catch(() => {});
  check((await q(`select 1 from enquiries where student_id=$1`, [stu.id])).length === 1, "enquiry created");

  /* 3. Booking request */
  await st.goto(`${BASE}/property/${SLUG}`);
  await st.getByRole("button", { name: /request booking/i }).first().click();
  const d = new Date(Date.now() + 20 * 864e5).toISOString().slice(0, 10);
  await st.fill('input[name="moveInDate"]', d);
  await st.getByRole("button", { name: "Send booking request" }).click();
  await st.waitForTimeout(2500);
  let [bk] = await q(`select * from bookings where student_id=$1`, [stu.id]);
  check(bk && bk.status === "pending", `booking request pending (${bk?.status})`);
  // Duplicate active booking must be refused
  await st.goto(`${BASE}/property/${SLUG}`);
  await st.getByRole("button", { name: /request booking/i }).first().click();
  await st.fill('input[name="moveInDate"]', d);
  await st.getByRole("button", { name: "Send booking request" }).click();
  await st.waitForTimeout(2500);
  check((await q(`select count(*)::int n from bookings where student_id=$1`, [stu.id]))[0].n === 1, "duplicate booking refused");

  /* 4. Admin activates booking fee (mock provider is available locally) */
  const admin = await login(browser, "admin@bedspacezm.test", "AdminPass12345");
  await admin.goto(BASE + "/admin/settings", { waitUntil: "networkidle" });
  const card = admin.locator("div.rounded-xl.border", { hasText: "booking_fee" }).first();
  await card.locator('input[name="isActive"]').check();
  await card.getByRole("button", { name: "Save" }).click();
  await admin.waitForTimeout(2000);
  check((await q(`select is_active from platform_charges where code='booking_fee'`))[0].is_active === true, "admin activated booking fee");

  /* 5. Landlord accepts → room reserved */
  const roomsBefore = (await q(`select available_rooms from properties where slug=$1`, [SLUG]))[0].available_rooms;
  const ll = await login(browser, "landlord@demo.bedspacezm.com", "Demo12345");
  await ll.goto(BASE + "/landlord/bookings");
  const row = ll.locator("div,tr", { hasText: bk.reference }).last();
  await ll.locator(`text=${bk.reference}`).first().waitFor();
  await ll.locator("article,li,tr,div.rounded-2xl", { hasText: bk.reference }).last().getByRole("button", { name: /^Accept$/ }).click();
  await ll.getByRole("button", { name: /Accept & reserve room/ }).click();
  await ll.waitForTimeout(2500);
  [bk] = await q(`select * from bookings where id=$1`, [bk.id]);
  const roomsAfter = (await q(`select available_rooms from properties where slug=$1`, [SLUG]))[0].available_rooms;
  check(bk.status === "accepted" && roomsAfter === roomsBefore - 1, `landlord accepted, room reserved (${bk.status}, ${roomsBefore}→${roomsAfter})`);

  /* 6. Student confirms → pays booking fee via mock (test mode) */
  await st.goto(`${BASE}/student/bookings/${bk.id}`);
  await st.getByRole("button", { name: /Confirm & pay/ }).click();
  await st.waitForURL(/\/pay\//, { timeout: 15000 });
  const ref = decodeURIComponent(st.url().split("/pay/")[1].split("?")[0]);
  check((await st.content()).includes("TEST MODE") || /test mode/i.test(await st.content()), "pay page shows TEST MODE banner");
  [bk] = await q(`select * from bookings where id=$1`, [bk.id]);
  check(bk.status === "awaiting_payment", `booking awaiting payment (${bk.status})`);
  // Payment must NOT be successful merely by visiting a return URL
  await st.goto(`${BASE}/pay/${ref}?status=success`);
  check((await q(`select status from payments where reference=$1`, [ref]))[0].status !== "successful", "redirect/query string cannot mark payment paid");
  await st.fill('input[name="phone"]', "0970000001");
  await st.getByRole("button", { name: /Pay now/ }).click();
  let pay;
  for (let i = 0; i < 20; i++) { await st.waitForTimeout(1500); [pay] = await q(`select * from payments where reference=$1`, [ref]); if (pay.status === "successful") break; }
  [bk] = await q(`select * from bookings where id=$1`, [bk.id]);
  check(pay.status === "successful" && pay.environment === "test", `payment verified successful in test env (${pay.status}/${pay.environment})`);
  check(bk.status === "confirmed", `booking confirmed after verified payment (${bk.status})`);
  check(!!pay.service_activated_at, "service activated");

  /* 7. Webhook idempotency + forged callback */
  const secret = env.PAYMENT_CALLBACK_SECRET || env.AUTH_SECRET;
  const token = crypto.createHmac("sha256", secret).update(`cb:${ref}`).digest("hex").slice(0, 32);
  const url = `${BASE}/api/payments/lipila/callback?ref=${encodeURIComponent(ref)}&token=${token}`;
  const body = JSON.stringify({ referenceId: ref, status: "Successful", amount: 50 });
  const r1 = await fetch(url, { method: "POST", body, headers: { "content-type": "application/json" } });
  const r2 = await fetch(url, { method: "POST", body, headers: { "content-type": "application/json" } });
  const evts = await q(`select count(*)::int n from payment_webhook_events where payment_reference=$1 and payload->>'amount' = '50'`, [ref]);
  const [pay2] = await q(`select * from payments where reference=$1`, [ref]);
  check(r1.status < 500 && r2.status < 500, `callback replay accepted gracefully (${r1.status}, ${r2.status})`);
  check(evts[0].n <= 1, `duplicate webhook stored once (${evts[0].n})`);
  check(+pay2.service_activated_at === +pay.service_activated_at, "service not re-activated on replay");
  const forged = await fetch(`${BASE}/api/payments/lipila/callback?ref=${encodeURIComponent(ref)}&token=deadbeef`, { method: "POST", body, headers: { "content-type": "application/json" } });
  check([400, 401, 403].includes(forged.status), `forged callback rejected (${forged.status})`);

  /* 8. Mock failure path: a second student payment that fails leaves booking unconfirmed */
  // (covered by unit-level checks of the mock: phone ending 0002 → failed)

  /* 9. Admin payments pages show the reference */
  await admin.goto(`${BASE}/admin/payments?q=${ref}`);
  check((await admin.content()).includes(ref), "admin payments list shows reference");
  await admin.goto(`${BASE}/admin/payments/${pay.id}`);
  check((await admin.content()).includes("Transaction log"), "admin payment detail renders");

  /* 10. Admin deactivates fee again */
  await admin.goto(BASE + "/admin/settings", { waitUntil: "networkidle" });
  const card2 = admin.locator("div.rounded-xl.border", { hasText: "booking_fee" }).first();
  await card2.locator('input[name="isActive"]').uncheck();
  await card2.getByRole("button", { name: "Save" }).click();
  const ok = await toast(admin, /Booking fee saved|saved/i);
  if (!ok) { await admin.screenshot({ path: "/tmp/bedspace-e2e-fee.png", fullPage: true }); console.log(await admin.locator("[data-sonner-toast]").allInnerTexts()); }
  check(ok, "save toast shown");
  await admin.waitForTimeout(500);
  check((await q(`select is_active from platform_charges where code='booking_fee'`))[0].is_active === false, "booking fee deactivated");

  /* 11. New landlord: create listing, upload photo, submit, admin approves */
  const llEmail = `e2e.landlord.${stamp}@example.com`;
  const nl = await register(browser, "landlord", llEmail);
  await nl.goto(BASE + "/landlord/properties/new", { waitUntil: "networkidle" });
  await nl.fill('input[name="title"]', `E2E Test Hostel ${stamp}`);
  await nl.fill('textarea[name="description"]', "A clean, secure student hostel with constant water supply, solar backup and fast Wi-Fi close to campus.");
  await nl.selectOption('select[name="category"]', "hostel");
  await nl.selectOption('select[name="province"]', "Lusaka");
  await nl.fill('input[name="town"]', "Lusaka");
  await nl.fill('input[name="area"]', "Chudleigh");
  await nl.fill('input[name="priceMonthly"]', "1500");
  await nl.fill('input[name="totalRooms"]', "10");
  await nl.fill('input[name="availableRooms"]', "4");
  await nl.locator('button[type="submit"]').last().click();
  await nl.waitForURL(/\/edit\?step=photos/, { timeout: 20000, waitUntil: "commit" }).catch(async (e) => { await nl.screenshot({ path: "/tmp/bedspace-e2e-newprop.png", fullPage: true }); throw e; });
  const [np] = await q(`select p.* from properties p join users u on u.id=p.landlord_id where u.email=$1`, [llEmail]);
  check(np && np.status === "draft", `listing created as draft (${np?.status})`);
  await nl.locator('input[type="file"]').setInputFiles(ROOT + "/public/demo/room-1.webp");
  for (let i = 0; i < 20; i++) { await nl.waitForTimeout(1000); if ((await q(`select 1 from property_images where property_id=$1`, [np.id])).length) break; }
  check((await q(`select 1 from property_images where property_id=$1`, [np.id])).length === 1, "photo uploaded");
  await nl.reload();
  await nl.getByRole("button", { name: /Submit for review/ }).click();
  await nl.waitForTimeout(2500);
  check((await q(`select status from properties where id=$1`, [np.id]))[0].status === "pending_review", "listing submitted for review");
  check((await (await fetch(`${BASE}/property/${np.slug}`)).status) === 404, "unapproved listing not public");
  await admin.goto(`${BASE}/admin/properties/${np.id}`);
  await admin.getByRole("button", { name: "Approve & publish" }).first().click();
  await admin.locator('[role="dialog"]').getByRole("button", { name: "Approve & publish" }).click();
  await admin.waitForTimeout(2500);
  check((await q(`select status from properties where id=$1`, [np.id]))[0].status === "published", "admin approved listing → published");
  check((await (await fetch(`${BASE}/property/${np.slug}`)).status) === 200, "approved listing is public");

  /* 12. Landlord verification: docs upload ≠ verified; admin approval required */
  await nl.goto(BASE + "/landlord/verification");
  const pdf = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n");
  const inputs = nl.locator('input[type="file"]');
  await inputs.nth(0).setInputFiles({ name: "nrc.pdf", mimeType: "application/pdf", buffer: pdf });
  await nl.waitForTimeout(2500);
  await inputs.nth(1).setInputFiles({ name: "deed.pdf", mimeType: "application/pdf", buffer: pdf });
  await nl.waitForTimeout(2500);
  const lid = (await q(`select id from users where email=$1`, [llEmail]))[0].id;
  const docs = await q(`select * from verification_documents where owner_id=$1`, [lid]);
  check(docs.length === 2, `2 private documents uploaded (${docs.length})`);
  check((await q(`select verification_status from landlord_profiles where user_id=$1`, [lid]))[0].verification_status === "unverified", "upload alone does not verify");
  const anonDoc = await fetch(`${BASE}/api/files/${docs[0]?.id}`);
  check([401, 403, 404].includes(anonDoc.status), `document not publicly accessible (${anonDoc.status})`);
  await nl.fill('input[name="idNumber"]', "123456/10/1");
  await nl.fill('textarea[name="propertyLocation"]', "Plot 12, Chudleigh, Lusaka");
  await nl.getByRole("button", { name: "Submit for verification" }).click();
  await nl.waitForTimeout(2500);
  const [ver] = await q(`select * from landlord_verifications where landlord_id=$1 order by created_at desc limit 1`, [lid]);
  check(ver && ver.status === "pending", `verification pending (${ver?.status})`);
  await admin.goto(`${BASE}/admin/verifications/${ver.id}`);
  const docRes = await admin.context().request.get(`${BASE}/api/files/${docs[0].id}`);
  check(docRes.status() === 200, `admin can view private document (${docRes.status()})`);
  await admin.getByRole("button", { name: "Approve & verify" }).first().click();
  await admin.locator('[role="dialog"]').getByRole("button", { name: "Approve & verify" }).click();
  await admin.waitForTimeout(2500);
  check((await q(`select verification_status from landlord_profiles where user_id=$1`, [lid]))[0].verification_status === "verified", "admin approval → verified");
  check((await q(`select count(*)::int n from audit_logs where action = 'document.view'`))[0].n >= 1, "document access audit-logged");

  /* 13. Suspension locks a user out */
  await admin.goto(`${BASE}/admin/users?q=${encodeURIComponent(stEmail)}`);
  await admin.getByRole("button", { name: /^Suspend$/ }).first().click();
  const dlg = admin.locator('[role="dialog"]');
  if (await dlg.count()) { const t = dlg.locator("textarea"); if (await t.count()) await t.fill("E2E suspension test"); await dlg.getByRole("button", { name: /Suspend/ }).click(); }
  await admin.waitForTimeout(2000);
  check((await q(`select status from users where id=$1`, [stu.id]))[0].status === "suspended", "admin suspended user");
  const r = await st.context().request.get(BASE + "/student", { maxRedirects: 0 });
  check(r.status() !== 200, `suspended user's session no longer works (${r.status()})`);

  await browser.close();
  await db.end();
  console.log(fails ? `\n${fails} FAILURES` : "\nALL PASSED");
  process.exit(fails ? 1 : 0);
})().catch(async (e) => { console.error("CRASH", e); process.exit(2); });
