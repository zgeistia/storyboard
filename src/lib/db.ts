import { PrismaClient } from "@/generated/prisma";

const globalForPrisma = globalThis as unknown as { zeepPrisma?: PrismaClient };

export const db =
  globalForPrisma.zeepPrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.zeepPrisma = db;
