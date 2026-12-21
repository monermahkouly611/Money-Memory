import request from "supertest";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { DAY, MINUTE, SIGNUP, TEST_ENV, makeApp, requestCode, resetDb, signUp, testPrisma } from "./helpers";

const EMAIL = "alice@example.com";

function wrongCode(code: string): string {
  return code === "000000" ? "111111" : "000000";
}

beforeEach(resetDb);
afterAll(async () => {
  await testPrisma().$disconnect();
});

describe("signup", () => {
  it("creates one user and two consents with the env versions", async () => {
    const t = makeApp();
    await signUp(t, EMAIL);
    const users = await t.prisma.user.findMany({ include: { consents: true } });
    expect(users).toHaveLength(1);
    const user = users[0];
    expect(user?.email).toBe(EMAIL);
    expect(user?.ageConfirmedAt).toBeInstanceOf(Date);
    expect(user?.locale).toBe("he");
    expect(user?.consents).toHaveLength(2);
    const terms = user?.consents.find((c) => c.type === "terms");
    const privacy = user?.consents.find((c) => c.type === "privacy");
    expect(terms?.version).toBe(TEST_ENV.TERMS_VERSION);
    expect(privacy?.version).toBe(TEST_ENV.PRIVACY_VERSION);
    expect(terms?.acceptedAt).toBeInstanceOf(Date);
    expect(privacy?.acceptedAt).toBeInstanceOf(Date);
  });

  it("normalizes the email (trim + lowercase)", async () => {
    const t = makeApp();
    await request(t.app).post("/auth/request-code").send({ email: "  Alice@Example.COM " });
    const code = t.sender.last(EMAIL)?.code ?? "";
    const res = await request(t.app)
      .post("/auth/verify-code")
      .send({ email: "ALICE@example.com", code, signup: SIGNUP });
    expect(res.status).toBe(200);
    expect(await t.prisma.user.count({ where: { email: EMAIL } })).toBe(1);
  });

  it.each([
    ["ageConfirmed missing", { acceptTerms: true }],
    ["acceptTerms missing", { ageConfirmed: true }],
    ["ageConfirmed false", { ageConfirmed: false, acceptTerms: true }],
    ["acceptTerms false", { ageConfirmed: true, acceptTerms: false }],
  ])("rejects signup with %s and creates no user", async (_name, signup) => {
    const t = makeApp();
    const code = await requestCode(t, EMAIL);
    const res = await request(t.app).post("/auth/verify-code").send({ email: EMAIL, code, signup });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "invalid_request" });
    expect(await t.prisma.user.count()).toBe(0);
  });

  it("returns 409 signup_required for an unknown email without signup, keeping the code usable", async () => {
    const t = makeApp();
    const code = await requestCode(t, EMAIL);
    const res = await request(t.app).post("/auth/verify-code").send({ email: EMAIL, code });
    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: "signup_required" });
    const row = await t.prisma.loginCode.findFirstOrThrow({ where: { email: EMAIL } });
    expect(row.usedAt).toBeNull();
    expect(row.attempts).toBe(0);
    expect(await t.prisma.user.count()).toBe(0);

    const retry = await request(t.app)
      .post("/auth/verify-code")
      .send({ email: EMAIL, code, signup: SIGNUP });
    expect(retry.status).toBe(200);
    expect(await t.prisma.user.count()).toBe(1);
  });
});

describe("sign-in", () => {
  it("signs in an existing user", async () => {
    const t = makeApp();
    await signUp(t, EMAIL);
    t.advance(2 * MINUTE);
    const code = await requestCode(t, EMAIL);
    const res = await request(t.app).post("/auth/verify-code").send({ email: EMAIL, code });
    expect(res.status).toBe(200);
    expect(typeof (res.body as { token: string }).token).toBe("string");
    expect(await t.prisma.user.count()).toBe(1);
    expect(await t.prisma.session.count()).toBe(2);
  });

  it("blocks after 5 wrong codes, even for the correct code", async () => {
    const t = makeApp();
    const code = await requestCode(t, EMAIL);
    const bad = wrongCode(code);
    for (let i = 0; i < 4; i += 1) {
      const res = await request(t.app).post("/auth/verify-code").send({ email: EMAIL, code: bad });
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: "code_invalid" });
    }
    const fifth = await request(t.app).post("/auth/verify-code").send({ email: EMAIL, code: bad });
    expect(fifth.body).toEqual({ error: "code_blocked" });
    const sixth = await request(t.app)
      .post("/auth/verify-code")
      .send({ email: EMAIL, code, signup: SIGNUP });
    expect(sixth.status).toBe(400);
    expect(sixth.body).toEqual({ error: "code_blocked" });
    expect(await t.prisma.user.count()).toBe(0);
  });

  it("refuses an expired code", async () => {
    const t = makeApp();
    const code = await requestCode(t, EMAIL);
    t.advance(10 * MINUTE + 1000);
    const res = await request(t.app)
      .post("/auth/verify-code")
      .send({ email: EMAIL, code, signup: SIGNUP });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "code_expired" });
    expect(await t.prisma.user.count()).toBe(0);
  });

  it("refuses a used code", async () => {
    const t = makeApp();
    const code = await requestCode(t, EMAIL);
    const body = { email: EMAIL, code, signup: SIGNUP };
    expect((await request(t.app).post("/auth/verify-code").send(body)).status).toBe(200);
    const again = await request(t.app).post("/auth/verify-code").send(body);
    expect(again.status).toBe(400);
    expect(again.body).toEqual({ error: "code_invalid" });
    expect(await t.prisma.session.count()).toBe(1);
  });

  it("refuses a code replaced by a newer one", async () => {
    const t = makeApp();
    const oldCode = await requestCode(t, EMAIL);
    t.advance(2 * MINUTE);
    const newCode = await requestCode(t, EMAIL);
    if (newCode !== oldCode) {
      const res = await request(t.app)
        .post("/auth/verify-code")
        .send({ email: EMAIL, code: oldCode, signup: SIGNUP });
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: "code_invalid" });
    }
    const older = await t.prisma.loginCode.findMany({ where: { email: EMAIL, usedAt: { not: null } } });
    expect(older).toHaveLength(1);
    const ok = await request(t.app)
      .post("/auth/verify-code")
      .send({ email: EMAIL, code: newCode, signup: SIGNUP });
    expect(ok.status).toBe(200);
  });
});

describe("request-code", () => {
  it("answers identically for known and unknown emails", async () => {
    const t = makeApp();
    await signUp(t, EMAIL);
    t.advance(2 * MINUTE);
    const known = await request(t.app).post("/auth/request-code").send({ email: EMAIL });
    const unknown = await request(t.app).post("/auth/request-code").send({ email: "nobody@example.com" });
    expect(known.status).toBe(202);
    expect(unknown.status).toBe(known.status);
    expect(unknown.body).toEqual(known.body);
    expect(unknown.text).toBe(known.text);
  });

  it("sends nothing for a second request within 60 seconds, with the same answer", async () => {
    const t = makeApp();
    const first = await request(t.app).post("/auth/request-code").send({ email: EMAIL });
    expect(t.sender.count()).toBe(1);
    t.advance(30_000);
    const second = await request(t.app).post("/auth/request-code").send({ email: EMAIL });
    expect(second.status).toBe(first.status);
    expect(second.text).toBe(first.text);
    expect(t.sender.count()).toBe(1);
    t.advance(31_000);
    await request(t.app).post("/auth/request-code").send({ email: EMAIL });
    expect(t.sender.count()).toBe(2);
  });

  it("allows at most 5 codes per hour", async () => {
    const t = makeApp();
    for (let i = 0; i < 7; i += 1) {
      await request(t.app).post("/auth/request-code").send({ email: EMAIL });
      t.advance(61_000);
    }
    expect(t.sender.count()).toBe(5);
  });

  it("rejects an invalid email with invalid_request", async () => {
    const t = makeApp();
    const res = await request(t.app).post("/auth/request-code").send({ email: "nope" });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "invalid_request" });
    expect(t.sender.count()).toBe(0);
  });
});

describe("storage and logs", () => {
  it("stores no plain code and no plain token", async () => {
    const t = makeApp();
    const code = await requestCode(t, EMAIL);
    const res = await request(t.app)
      .post("/auth/verify-code")
      .send({ email: EMAIL, code, signup: SIGNUP });
    const token = (res.body as { token: string }).token;
    const row = await t.prisma.loginCode.findFirstOrThrow({ where: { email: EMAIL } });
    expect(row.codeHash).not.toBe(code);
    expect(row.codeHash).toMatch(/^[0-9a-f]{64}$/);
    const session = await t.prisma.session.findFirstOrThrow();
    expect(session.tokenHash).not.toBe(token);
    expect(session.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(session.expiresAt.getTime() - session.createdAt.getTime()).toBe(30 * DAY);
  });

  it("logs no email, code or token over a whole flow", async () => {
    const spies = (["log", "info", "warn", "error"] as const).map((m) =>
      vi.spyOn(console, m).mockImplementation(() => undefined),
    );
    try {
      const t = makeApp();
      const code = await requestCode(t, EMAIL);
      await request(t.app).post("/auth/verify-code").send({ email: EMAIL, code: wrongCode(code) });
      const res = await request(t.app)
        .post("/auth/verify-code")
        .send({ email: EMAIL, code, signup: SIGNUP });
      const token = (res.body as { token: string }).token;
      await request(t.app).get("/me").set("Authorization", `Bearer ${token}`);
      await request(t.app).post("/auth/sign-out").set("Authorization", `Bearer ${token}`);
      await request(t.app).post("/auth/request-code").set("Content-Type", "application/json").send("{bad");
      const output = JSON.stringify(spies.flatMap((s) => s.mock.calls));
      expect(output).not.toContain(EMAIL);
      expect(output).not.toContain(code);
      expect(output).not.toContain(token);
    } finally {
      spies.forEach((s) => s.mockRestore());
    }
  });
});
