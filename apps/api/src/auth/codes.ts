import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import type { PrismaClient } from "@prisma/client";
import type { CodeSender } from "../mail/codeSender";

export const CODE_TTL_MINUTES = 10;
export const MAX_ATTEMPTS = 5;
export const MIN_RESEND_SECONDS = 60;
export const MAX_CODES_PER_HOUR = 5;

/** 6 random digits, zero-padded. */
export function generateCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

/** HMAC-SHA256(secret, email:code) as hex. The plain code is never stored. */
export function hashCode(secret: string, email: string, code: string): string {
  return createHmac("sha256", secret).update(`${email}:${code}`).digest("hex");
}

/** Constant-time comparison of two hex digests. */
export function hashesEqual(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

/**
 * Creates and sends a new code unless the email is throttled.
 * Returns silently either way so the caller cannot tell the difference.
 */
export async function issueCode(
  prisma: PrismaClient,
  sender: CodeSender,
  secret: string,
  email: string,
  now: Date,
): Promise<void> {
  const minuteAgo = new Date(now.getTime() - MIN_RESEND_SECONDS * 1000);
  const hourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const [lastMinute, lastHour] = await Promise.all([
    prisma.loginCode.count({ where: { email, createdAt: { gt: minuteAgo } } }),
    prisma.loginCode.count({ where: { email, createdAt: { gt: hourAgo } } }),
  ]);
  if (lastMinute >= 1 || lastHour >= MAX_CODES_PER_HOUR) return;

  const code = generateCode();
  await prisma.$transaction([
    prisma.loginCode.updateMany({
      where: { email, usedAt: null },
      data: { usedAt: now },
    }),
    prisma.loginCode.create({
      data: {
        email,
        codeHash: hashCode(secret, email, code),
        expiresAt: new Date(now.getTime() + CODE_TTL_MINUTES * 60 * 1000),
        createdAt: now,
      },
    }),
  ]);
  await sender.send({ email, code });
}
