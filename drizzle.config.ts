import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

// drizzle-kit tidak membaca .env.local otomatis, jadi dimuat manual di sini.
for (const f of [".env.local", ".env"]) {
  if (existsSync(f)) process.loadEnvFile(f);
}

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL belum ada. Isi di .env.local (atau jalankan `vercel env pull .env.local`).");
}

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL },
});
