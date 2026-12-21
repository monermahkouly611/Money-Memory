import { PrismaClient } from "@prisma/client";

/** Creates a PrismaClient; pass a url to override DATABASE_URL (used by tests). */
export function createPrismaClient(url?: string): PrismaClient {
  return url ? new PrismaClient({ datasources: { db: { url } } }) : new PrismaClient();
}
