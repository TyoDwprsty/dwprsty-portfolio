import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// Same precedence as Next.js: .env.local (local development, git-ignored) wins over .env.
config({ path: [".env.local", ".env"], quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Migrations use the same database as the app. DIRECT_URL is only needed
    // if DATABASE_URL ever points at a connection pooler (e.g. PgBouncer).
    url: process.env["DIRECT_URL"] || process.env["DATABASE_URL"],
  },
});
