import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from "@shared/schema";

// `pg` is CommonJS-only, so we import the default and destructure Pool.
// Works with local Postgres, Railway Postgres, Neon Postgres (standard
// connection string), or any PG-compatible DB. The previous Neon-serverless
// (WebSocket) driver was incompatible with local Postgres and any non-Neon
// production host.

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle(pool, { schema });

