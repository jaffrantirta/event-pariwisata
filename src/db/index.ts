import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { drizzle as drizzlePg, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL belum diisi (lihat .env.example)");

// Neon -> driver HTTP serverless (cocok untuk Vercel).
// Postgres lain (mis. lokal) -> node-postgres.
const isNeon = /neon\.tech/.test(url);

// Keduanya punya API query builder yang sama; tipe disatukan supaya mudah dipakai.
export const db = (isNeon
  ? drizzleNeon(neon(url), { schema })
  : drizzlePg(new Pool({ connectionString: url }), { schema })) as unknown as NodePgDatabase<typeof schema>;
