import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

/**
 * Neon PostgreSQL works over the standard Postgres protocol, so we use
 * node-postgres. On Vercel use Neon's *pooled* connection string
 * (host contains "-pooler") to avoid exhausting connections.
 */
const globalForDb = globalThis as unknown as { pgPool?: Pool };

function createPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  const isLocal = /localhost|127\.0\.0\.1/.test(connectionString);
  return new Pool({
    connectionString,
    max: process.env.VERCEL ? 3 : 10,
    idleTimeoutMillis: 20_000,
    ssl: isLocal ? false : { rejectUnauthorized: true },
  });
}

let instance: NodePgDatabase<typeof schema> | undefined;

function getDb() {
  if (!instance) {
    const pool = globalForDb.pgPool ?? createPool();
    globalForDb.pgPool = pool;
    instance = drizzle(pool, { schema });
  }
  return instance;
}

/**
 * Lazily connected: importing this module never needs DATABASE_URL, so `next build`
 * succeeds without database access. The connection is created on first query.
 */
export const db = new Proxy({} as NodePgDatabase<typeof schema>, {
  get(_target, prop) {
    const real = getDb();
    const value = Reflect.get(real, prop, real);
    return typeof value === "function" ? value.bind(real) : value;
  },
});
export type DB = typeof db;
export type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];
export { schema };
