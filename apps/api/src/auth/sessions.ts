import { createHash, randomBytes } from "node:crypto";
import type { Prisma } from "@prisma/client";

export const SESSION_DAYS = 30;

/** SHA-256 hex of a session token. Only the hash is stored. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Creates a session and returns the plain token (shown once, never stored). */
export async function createSession(
  db: Prisma.TransactionClient,
  userId: string,
  now: Date,
): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await db.session.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      expiresAt: new Date(now.getTime() + SESSION_DAYS * 24 * 60 * 60 * 1000),
      createdAt: now,
    },
  });
  return token;
}
