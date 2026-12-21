import { existsSync } from "node:fs";
import path from "node:path";
import type { Express } from "express";
import type { PrismaClient } from "@prisma/client";
import request from "supertest";
import { createApp } from "../src/app";
import { createPrismaClient } from "../src/db";
import { createMemorySender, type MemorySender } from "../src/mail/memorySender";
import { assertSafeTestDatabase } from "./testDb";

export const TEST_ENV = {
  SESSION_SECRET: "test-secret-test-secret-test-secret-1234",
  TERMS_VERSION: "test-terms-v1",
  PRIVACY_VERSION: "test-privacy-v1",
} as const;

export const SIGNUP = { ageConfirmed: true, acceptTerms: true } as const;

let client: PrismaClient | undefined;

/** One PrismaClient on TEST_DATABASE_URL. Throws unless it is a local *_test db. */
export function testPrisma(): PrismaClient {
  if (!client) {
    const envFile = path.resolve(import.meta.dirname, "..", ".env");
    if (!process.env.TEST_DATABASE_URL && existsSync(envFile)) process.loadEnvFile(envFile);
    client = createPrismaClient(assertSafeTestDatabase(process.env.TEST_DATABASE_URL));
  }
  return client;
}

export async function resetDb(): Promise<void> {
  await testPrisma().$executeRawUnsafe(
    'TRUNCATE "Session","Consent","LoginCode","Obligation","Transaction","User" RESTART IDENTITY CASCADE',
  );
}

export interface TestApp {
  app: Express;
  sender: MemorySender;
  prisma: PrismaClient;
  /** Moves the clock forward by the given milliseconds. */
  advance(ms: number): void;
}

export function makeApp(): TestApp {
  let current = new Date("2026-06-01T09:00:00.000Z");
  const sender = createMemorySender();
  const prisma = testPrisma();
  const app = createApp({ prisma, codeSender: sender, now: () => new Date(current), env: TEST_ENV });
  return {
    app,
    sender,
    prisma,
    advance(ms) {
      current = new Date(current.getTime() + ms);
    },
  };
}

/** Requests a code and returns it from the memory sender. */
export async function requestCode(t: TestApp, email: string): Promise<string> {
  const res = await request(t.app).post("/auth/request-code").send({ email });
  if (res.status !== 202) throw new Error("request-code failed");
  const msg = t.sender.last(email);
  if (!msg) throw new Error("no code sent");
  return msg.code;
}

/** Full signup flow; returns the session token. */
export async function signUp(t: TestApp, email: string): Promise<string> {
  const code = await requestCode(t, email);
  const res = await request(t.app)
    .post("/auth/verify-code")
    .send({ email, code, signup: SIGNUP });
  if (res.status !== 200) throw new Error("signup failed");
  return (res.body as { token: string }).token;
}

export const MINUTE = 60_000;
export const DAY = 24 * 60 * MINUTE;
