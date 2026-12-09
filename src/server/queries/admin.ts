import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";

export async function adminStats() {
  const r = await db.execute<{
    students: number; landlords: number; properties: number; active: number; pending: number; verifications: number; reports: number;
    bookings: number; confirmed: number; revenue: number; revenue30: number; payments_open: number; verified_landlords: number; suspended: number;
  }>(sql`
    select
      (select count(*)::int from users where role = 'student') as students,
      (select count(*)::int from users where role = 'landlord') as landlords,
      (select count(*)::int from users where status = 'suspended') as suspended,
      (select count(*)::int from landlord_profiles where verification_status = 'verified') as verified_landlords,
      (select count(*)::int from properties) as properties,
      (select count(*)::int from properties where status = 'published') as active,
      (select count(*)::int from properties where status = 'pending_review') as pending,
      (select count(*)::int from landlord_verifications where status = 'pending') as verifications,
      (select count(*)::int from reports where status in ('open','reviewing')) as reports,
      (select count(*)::int from bookings) as bookings,
      (select count(*)::int from bookings where status = 'confirmed') as confirmed,
      (select coalesce(sum(amount),0)::float from payments where status = 'successful' and environment = 'live') as revenue,
      (select coalesce(sum(amount),0)::float from payments where status = 'successful' and environment = 'live' and paid_at > now() - interval '30 days') as revenue30,
      (select count(*)::int from payments where status in ('pending','processing')) as payments_open
  `);
  return r.rows[0]!;
}

export async function growthSeries(months = 6) {
  const r = await db.execute<{ month: string; students: number; landlords: number; listings: number; revenue: number; bookings: number }>(sql`
    select to_char(m, 'Mon YY') as month,
      (select count(*)::int from users u where u.role = 'student' and date_trunc('month', u.created_at) = m) as students,
      (select count(*)::int from users u where u.role = 'landlord' and date_trunc('month', u.created_at) = m) as landlords,
      (select count(*)::int from properties p where date_trunc('month', p.created_at) = m) as listings,
      (select count(*)::int from bookings b where date_trunc('month', b.created_at) = m) as bookings,
      (select coalesce(sum(amount),0)::float from payments x where x.status = 'successful' and x.environment = 'live' and date_trunc('month', x.paid_at) = m) as revenue
    from generate_series(date_trunc('month', now()) - make_interval(months => ${months - 1}), date_trunc('month', now()), interval '1 month') m
  `);
  return r.rows;
}

export async function revenueByPurpose() {
  const r = await db.execute<{ purpose: string; total: number; count: number }>(sql`
    select purpose::text, coalesce(sum(amount),0)::float as total, count(*)::int as count
    from payments where status = 'successful' and environment = 'live' group by purpose
  `);
  return r.rows;
}

export async function listingsByTown() {
  const r = await db.execute<{ town: string; count: number }>(sql`
    select town, count(*)::int as count from properties where status = 'published' group by town order by count desc limit 8
  `);
  return r.rows;
}
