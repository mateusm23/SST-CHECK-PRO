import { config } from "dotenv";
config();

import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

// Em serverless (Vercel) cada instância abre o próprio pool: manter pequeno
// e usar a URL "pooled" do Neon (DATABASE_URL), não a direta.
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: process.env.VERCEL ? 3 : 10,
  idleTimeoutMillis: 10_000,
});
export const db = drizzle(pool, { schema });
