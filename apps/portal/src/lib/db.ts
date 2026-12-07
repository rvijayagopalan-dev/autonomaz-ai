import { Pool } from "pg";
const globalForPg = globalThis as unknown as { autonomazPool?: Pool };
export function db() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured");
  if (!globalForPg.autonomazPool) globalForPg.autonomazPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
    ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: true } : undefined
  });
  return globalForPg.autonomazPool;
}