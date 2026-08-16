import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { zeepPrisma?: PrismaClient };

const datasourceUrl = process.env.DATABASE_URL || "file:./dev.db";
if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = datasourceUrl;
}

export const db =
  globalForPrisma.zeepPrisma ??
  new PrismaClient({
    datasourceUrl,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.zeepPrisma = db;
