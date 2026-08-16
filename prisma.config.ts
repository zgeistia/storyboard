import { readFileSync } from "node:fs";
import { defineConfig } from "prisma/config";

function databaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  try {
    const match = readFileSync(".env", "utf8").match(/^DATABASE_URL=(.*)$/m);
    if (match?.[1]) {
      const value = match[1].trim().replace(/^["']|["']$/g, "");
      if (value) return value;
    }
  } catch {
    // Railway build has no committed .env
  }
  return "file:./dev.db";
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  engine: "classic",
  datasource: {
    url: databaseUrl(),
  },
});
