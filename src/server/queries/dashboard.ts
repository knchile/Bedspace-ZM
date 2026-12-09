import "server-only";
import { and, desc, eq, sql, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { bookings, enquiries, enquiryMessages, properties, users } from "@/db/schema";

export async function listEnquiries(where: SQL, otherSide: "student" | "landlord") {
  const other = alias(users, "other");
  return db
    .select({
      id: enquiries.id,
      subject: enquiries.subject,
      status: enquiries.status,
      lastMessageAt: enquiries.lastMessageAt,
      otherName: other.name,
      preview: sql<string | null>`(select body from ${enquiryMessages} m where m.enquiry_id = ${enquiries.id} order by m.created_at desc limit 1)`,
    })
    .from(enquiries)
    .innerJoin(other, eq(other.id, otherSide === "student" ? enquiries.studentId : enquiries.landlordId))
    .where(where)
    .orderBy(desc(enquiries.lastMessageAt))
    .limit(100);
}

export async function getEnquiry(id: string) {
  const [row] = await db
    .select({ e: enquiries, title: properties.title, slug: properties.slug })
    .from(enquiries)
    .innerJoin(properties, eq(properties.id, enquiries.propertyId))
    .where(eq(enquiries.id, id))
    .limit(1);
  return row ?? null;
}

export async function listBookings(where: SQL) {
  const student = alias(users, "student");
  return db
    .select({
      b: bookings,
      title: properties.title,
      slug: properties.slug,
      town: properties.town,
      priceMonthly: properties.priceMonthly,
      availableRooms: properties.availableRooms,
      studentName: student.name,
      studentPhone: student.phone,
    })
    .from(bookings)
    .innerJoin(properties, eq(properties.id, bookings.propertyId))
    .innerJoin(student, eq(student.id, bookings.studentId))
    .where(where)
    .orderBy(desc(bookings.createdAt))
    .limit(200);
}

export { and, eq };
