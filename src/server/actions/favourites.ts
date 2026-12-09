"use server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { favourites, properties } from "@/db/schema";
import { getCurrentUser } from "../session";

export async function toggleFavourite(propertyId: string): Promise<{ ok: boolean; favourited?: boolean; requiresLogin?: boolean; message?: string }> {
  const me = await getCurrentUser();
  if (!me || me.role !== "student") return { ok: false, requiresLogin: true };
  if (!z.uuid().safeParse(propertyId).success) return { ok: false, message: "Invalid property" };
  const [p] = await db.select({ id: properties.id }).from(properties).where(and(eq(properties.id, propertyId), eq(properties.status, "published"))).limit(1);
  if (!p) return { ok: false, message: "Property not found" };
  const deleted = await db.delete(favourites).where(and(eq(favourites.userId, me.id), eq(favourites.propertyId, propertyId))).returning();
  if (deleted.length) return { ok: true, favourited: false };
  await db.insert(favourites).values({ userId: me.id, propertyId }).onConflictDoNothing();
  return { ok: true, favourited: true };
}
