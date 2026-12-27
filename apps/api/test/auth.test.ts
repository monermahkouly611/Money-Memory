import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadConfig } from "../src/config.js";
import { setup, signUp } from "./helpers.js";
import { testProvider } from "./testProvider.js";

describe("sign-in", () => {
  it("sends a 6-digit code, stores it hashed, and signs a new user up with consent", async () => {
    const ctx = setup();
    await request(ctx.app).post("/v1/auth/request-code").send({ email: "A@Example.com" }).expect(204);
    expect(ctx.sent[0]?.code).toMatch(/^\d{6}$/);
    expect(ctx.tables.loginCode.rows[0]?.codeHash).not.toContain(ctx.sent[0]?.code ?? "?");
    const token = await signUp(setup(), "b@example.com");
    expect(token.length).toBeGreaterThan(20);
  });

  it("existing users sign in without the consent step", async () => {
    const ctx = setup();
    await signUp(ctx, "a@example.com");
    await request(ctx.app).post("/v1/auth/request-code").send({ email: "a@example.com" }).expect(204);
    const code = ctx.sent[ctx.sent.length - 1]?.code ?? "";
    const res = await request(ctx.app).post("/v1/auth/verify").send({ email: "a@example.com", code }).expect(200);
    expect(res.body.status).toBe("signed_in");
  });

  it("rejects a wrong code, locks after 5 attempts, and a code works only once", async () => {
    const ctx = setup();
    await request(ctx.app).post("/v1/auth/request-code").send({ email: "a@example.com" }).expect(204);
    const code = ctx.sent[0]?.code ?? "";
    const wrong = code === "000000" ? "111111" : "000000";
    for (let i = 0; i < 5; i += 1) {
      await request(ctx.app).post("/v1/auth/verify").send({ email: "a@example.com", code: wrong }).expect(400);
    }
    await request(ctx.app).post("/v1/auth/verify").send({ email: "a@example.com", code }).expect(429);

    const ctx2 = setup();
    await request(ctx2.app).post("/v1/auth/request-code").send({ email: "a@example.com" }).expect(204);
    const c2 = ctx2.sent[0]?.code ?? "";
    await request(ctx2.app).post("/v1/auth/verify").send({ email: "a@example.com", code: c2 }).expect(200);
    await request(ctx2.app).post("/v1/auth/verify").send({ email: "a@example.com", code: c2 }).expect(400);
  });

  it("still allows only 5 tries when many guesses arrive at the same moment", async () => {
    const ctx = setup({}, { delayMs: 15 });
    await request(ctx.app).post("/v1/auth/request-code").send({ email: "a@example.com" }).expect(204);
    const code = ctx.sent[0]?.code ?? "";
    const wrong = code === "000000" ? "111111" : "000000";
    const answers = await Promise.all(
      Array.from({ length: 40 }, () => request(ctx.app).post("/v1/auth/verify").send({ email: "a@example.com", code: wrong })),
    );
    expect(answers.filter((r) => r.status === 400)).toHaveLength(5);
    expect(answers.filter((r) => r.status === 429)).toHaveLength(35);
    // Even the right code is refused once the tries are gone.
    await request(ctx.app).post("/v1/auth/verify").send({ email: "a@example.com", code }).expect(429);
  });

  it("signs in when the right code is the fifth try", async () => {
    const ctx = setup();
    await request(ctx.app).post("/v1/auth/request-code").send({ email: "a@example.com" }).expect(204);
    const code = ctx.sent[0]?.code ?? "";
    const wrong = code === "000000" ? "111111" : "000000";
    for (let i = 0; i < 4; i += 1) {
      await request(ctx.app).post("/v1/auth/verify").send({ email: "a@example.com", code: wrong }).expect(400);
    }
    await request(ctx.app).post("/v1/auth/verify").send({ email: "a@example.com", code }).expect(200);
  });

  it("rejects an expired code", async () => {
    const ctx = setup();
    await request(ctx.app).post("/v1/auth/request-code").send({ email: "a@example.com" }).expect(204);
    ctx.tables.loginCode.rows[0]!.expiresAt = new Date(Date.now() - 1000);
    await request(ctx.app)
      .post("/v1/auth/verify")
      .send({ email: "a@example.com", code: ctx.sent[0]?.code ?? "" })
      .expect(400);
  });

  it("limits code requests per hour", async () => {
    const ctx = setup();
    for (let i = 0; i < 5; i += 1) {
      await request(ctx.app).post("/v1/auth/request-code").send({ email: "a@example.com" }).expect(204);
    }
    await request(ctx.app).post("/v1/auth/request-code").send({ email: "a@example.com" }).expect(429);
  });

  it("never sends more than 5 codes when many requests arrive at the same moment", async () => {
    const ctx = setup({}, { delayMs: 15 });
    await Promise.all(
      Array.from({ length: 20 }, () => request(ctx.app).post("/v1/auth/request-code").send({ email: "a@example.com" })),
    );
    expect(ctx.sent.length).toBeLessThanOrEqual(5);
  });

  it("a code whose email failed to send does not count towards the limit", async () => {
    const ctx = setup({}, { failSends: 6 });
    for (let i = 0; i < 6; i += 1) {
      await request(ctx.app).post("/v1/auth/request-code").send({ email: "a@example.com" }).expect(502);
    }
    expect(ctx.tables.loginCode.rows).toHaveLength(0);
    await request(ctx.app).post("/v1/auth/request-code").send({ email: "a@example.com" }).expect(204);
  });

  it("signup needs 18+, terms and the financial-data consent to be true, and a valid token", async () => {
    const ctx = setup();
    await request(ctx.app).post("/v1/auth/request-code").send({ email: "a@example.com" }).expect(204);
    const v = await request(ctx.app)
      .post("/v1/auth/verify")
      .send({ email: "a@example.com", code: ctx.sent[0]?.code ?? "" })
      .expect(200);
    const base = { signupToken: v.body.signupToken, locale: "he" };
    const all = { ageConfirmed: true, acceptedTerms: true, acceptedFinancial: true };
    await request(ctx.app).post("/v1/auth/signup").send({ ...base, ...all, ageConfirmed: false }).expect(400);
    await request(ctx.app).post("/v1/auth/signup").send({ ...base, ...all, acceptedTerms: false }).expect(400);
    await request(ctx.app).post("/v1/auth/signup").send({ ...base, ...all, acceptedFinancial: false }).expect(400);
    // Older clients that do not send the financial consent are refused too.
    await request(ctx.app).post("/v1/auth/signup").send({ ...base, ageConfirmed: true, acceptedTerms: true }).expect(400);
    await request(ctx.app)
      .post("/v1/auth/signup")
      .send({ ...base, ...all, signupToken: "x.y" })
      .expect(400);
    expect(ctx.tables.user.rows).toHaveLength(0);
  });

  it("dev code works only when enabled and never in production", async () => {
    const ctx = setup({ devCodeEnabled: true });
    await request(ctx.app).post("/v1/auth/request-code").send({ email: "a@example.com" }).expect(204);
    expect(ctx.sent).toHaveLength(0);
    await request(ctx.app).post("/v1/auth/verify").send({ email: "a@example.com", code: "123456" }).expect(200);
    expect(() =>
      loadConfig({ DATABASE_URL: "x", SESSION_SECRET: "x".repeat(20), APP_ENV: "production", ALLOW_DEV_CODE: "true" }),
    ).toThrow();
    const hosted = { DATABASE_URL: "x", SESSION_SECRET: "x".repeat(20), RENDER: "true" };
    expect(() => loadConfig({ ...hosted, ALLOW_DEV_CODE: "true" })).toThrow(/local computer only/);
    expect(loadConfig(hosted).devCodeEnabled).toBe(false);
  });

  it("requires a session for /me and deletes the account with its data", async () => {
    const ctx = setup();
    await request(ctx.app).get("/v1/me").expect(401);
    const token = await signUp(ctx, "a@example.com");
    await request(ctx.app).get("/v1/me").set("Authorization", `Bearer ${token}`).expect(200);
    await request(ctx.app)
      .post("/v1/transactions")
      .set("Authorization", `Bearer ${token}`)
      .send({ type: "expense", name: "x", amountAgorot: 100, date: "2026-11-01" })
      .expect(201);
    await request(ctx.app).delete("/v1/me").set("Authorization", `Bearer ${token}`).expect(204);
    expect(ctx.tables.transaction.rows).toHaveLength(0);
    await request(ctx.app).get("/v1/me").set("Authorization", `Bearer ${token}`).expect(401);
  });

  it("sign-out and account deletion never touch another user's session", async () => {
    const ctx = setup();
    const a = await signUp(ctx, "a@example.com");
    const b = await signUp(ctx, "b@example.com");
    const c = await signUp(ctx, "c@example.com");
    await request(ctx.app).post("/v1/auth/logout").set("Authorization", `Bearer ${a}`).expect(204);
    await request(ctx.app).get("/v1/me").set("Authorization", `Bearer ${a}`).expect(401);
    await request(ctx.app).delete("/v1/me").set("Authorization", `Bearer ${b}`).expect(204);
    const me = await request(ctx.app).get("/v1/me").set("Authorization", `Bearer ${c}`).expect(200);
    expect(me.body.email).toBe("c@example.com");
  });

  it("delete account also removes the sign-in codes stored for the email", async () => {
    const ctx = setup();
    const token = await signUp(ctx, "gone@example.com");
    expect(ctx.tables.loginCode.rows.length).toBeGreaterThan(0);
    await request(ctx.app).delete("/v1/me").set("Authorization", `Bearer ${token}`).expect(204);
    expect(ctx.tables.loginCode.rows).toHaveLength(0);
  });

  it("removes codes and sessions that expired more than a day ago", async () => {
    const ctx = setup();
    const old = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
    await ctx.tables.loginCode.create({ data: { email: "old@example.com", codeHash: "x", expiresAt: old } });
    await ctx.tables.session.create({ data: { userId: "u", tokenHash: "x", expiresAt: old } });
    await request(ctx.app).post("/v1/auth/request-code").send({ email: "new@example.com" }).expect(204);
    expect(ctx.tables.loginCode.rows.map((r) => r.email)).toEqual(["new@example.com"]);
    expect(ctx.tables.session.rows).toHaveLength(0);
  });
});

describe("sign out on all devices", () => {
  it("ends every session of the signed-in user and leaves another user's sessions", async () => {
    const ctx = setup();
    const first = await signUp(ctx, "a@example.com");
    await request(ctx.app).post("/v1/auth/request-code").send({ email: "a@example.com" }).expect(204);
    const code = ctx.sent[ctx.sent.length - 1]?.code ?? "";
    const second = (await request(ctx.app).post("/v1/auth/verify").send({ email: "a@example.com", code }).expect(200)).body
      .token as string;
    const other = await signUp(ctx, "b@example.com");
    const me = (token: string) => request(ctx.app).get("/v1/me").set("Authorization", `Bearer ${token}`);

    await request(ctx.app).post("/v1/auth/logout-all").set("Authorization", `Bearer ${first}`).expect(204);
    await me(first).expect(401);
    await me(second).expect(401);
    const still = await me(other).expect(200);
    expect(still.body.email).toBe("b@example.com");
  });

  it("needs a session", async () => {
    const ctx = setup();
    await request(ctx.app).post("/v1/auth/logout-all").expect(401);
  });
});

describe("deleting an account with a paid plan", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  async function withAccount(provider = testProvider()) {
    const ctx = setup({}, { billingProviders: [provider] });
    const token = await signUp(ctx, "a@example.com");
    const userId = ctx.tables.user!.rows[0]!.id as string;
    const add = (providerRef: string, over: Record<string, unknown> = {}) =>
      ctx.tables.membership!.create({
        data: { userId, provider: provider.id, providerRef, status: "active", paidUntil: new Date(), ...over },
      });
    const remove = () => request(ctx.app).delete("/v1/me").set("Authorization", `Bearer ${token}`);
    const counts = () => ({
      users: ctx.tables.user!.rows.length,
      sessions: ctx.tables.session!.rows.length,
      codes: ctx.tables.loginCode!.rows.length,
      memberships: ctx.tables.membership!.rows.length,
    });
    return { ...ctx, provider, token, userId, add, remove, counts };
  }
  const nothingLeft = { users: 0, sessions: 0, codes: 0, memberships: 0 };

  it("stops the charges before deleting anything", async () => {
    const ctx = await withAccount();
    await ctx.add("order-1");
    await ctx.add("order-2", { status: "past_due" });
    const usersAtStop: number[] = [];
    ctx.provider.onStop = async () => {
      usersAtStop.push(ctx.tables.user!.rows.length);
    };
    await ctx.remove().expect(204);
    expect(usersAtStop).toEqual([1, 1]);
    expect(ctx.provider.stopped).toEqual(["order-1", "order-2"]);
    expect(ctx.counts()).toEqual(nothingLeft);
  });

  it("deletes nothing when the provider fails, and a second try works", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const ctx = await withAccount();
    await ctx.add("order-1");
    const before = ctx.counts();
    expect(before.codes).toBeGreaterThan(0);
    ctx.provider.failStops = 1;
    const res = await ctx.remove().expect(502);
    expect(res.body.error.code).toBe("cancel_failed");
    expect(ctx.counts()).toEqual(before);
    expect(logged.mock.calls).toEqual([["stopping a renewal failed"]]);
    await ctx.remove().expect(204);
    expect(ctx.counts()).toEqual(nothingLeft);
  });

  it("deletes nothing when a provider is not registered", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const ctx = await withAccount();
    await ctx.add("order-1", { provider: "removed" });
    const before = ctx.counts();
    await ctx.remove().expect(502);
    expect(ctx.counts()).toEqual(before);
  });

  it("does not call for an ended or cancelled plan, and does call for a refunded one", async () => {
    const ctx = await withAccount();
    await ctx.add("expired", { status: "expired" });
    await ctx.add("cancelled", { cancelAtPeriodEnd: true });
    await ctx.add("cancelled-elsewhere", { cancelAtPeriodEnd: true, provider: "removed" });
    await ctx.add("refunded", { status: "refunded" });
    await ctx.remove().expect(204);
    expect(ctx.provider.stopped).toEqual(["refunded"]);
    expect(ctx.counts()).toEqual(nothingLeft);
  });

  it("makes no call without a membership", async () => {
    const ctx = await withAccount();
    await ctx.remove().expect(204);
    expect(ctx.provider.stopped).toEqual([]);
  });

  it("deletes without a call when only the store can stop the renewal", async () => {
    const ctx = await withAccount(testProvider({ id: "shop", renewalStop: "store" }));
    ctx.provider.failStops = 1;
    await ctx.add("order-1");
    await ctx.remove().expect(204);
    expect(ctx.provider.stopped).toEqual([]);
    expect(ctx.counts()).toEqual(nothingLeft);
  });

  it("also stops a membership that appears while the others are being stopped", async () => {
    const ctx = await withAccount();
    await ctx.add("order-1");
    ctx.provider.onStop = async (ref) => {
      if (ref === "order-1") await ctx.add("order-2");
    };
    await ctx.remove().expect(204);
    expect(ctx.provider.stopped).toEqual(["order-1", "order-2"]);
    expect(ctx.counts()).toEqual(nothingLeft);
  });

  it("gives up after 3 rounds when new memberships keep appearing", async () => {
    const ctx = await withAccount();
    await ctx.add("order-0");
    let next = 1;
    ctx.provider.onStop = async () => {
      await ctx.add(`order-${next++}`);
    };
    const res = await ctx.remove().expect(502);
    expect(res.body.error.code).toBe("cancel_failed");
    expect(ctx.provider.stopped).toEqual(["order-0", "order-1", "order-2"]);
    expect(ctx.tables.user!.rows).toHaveLength(1);
    expect(ctx.tables.loginCode!.rows.length).toBeGreaterThan(0);
  });

  it("never stops or deletes another person's membership", async () => {
    const ctx = await withAccount();
    await signUp(ctx, "b@example.com");
    const other = ctx.tables.user!.rows[1]!.id as string;
    await ctx.add("theirs", { userId: other });
    await ctx.remove().expect(204);
    expect(ctx.provider.stopped).toEqual([]);
    expect(ctx.tables.membership!.rows).toHaveLength(1);
    expect(ctx.tables.user!.rows).toHaveLength(1);
  });
});
