import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "../src/db/schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");
const isLocal = /localhost|127\.0\.0\.1/.test(url);
export const pool = new Pool({ connectionString: url, max: 2, ssl: isLocal ? false : { rejectUnauthorized: true } });
export const db = drizzle(pool, { schema });
export { schema };
