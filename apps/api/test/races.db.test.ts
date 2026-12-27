import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { createSession } from "../src/auth/sessions.js";
import { applyEvent, receiveNotice } from "../src/billing/apply.js";
import type { BillingEvent } from "../src/billing/provider.js";
import { createDb, type Db } from "../src/db.js";
import { testConfig } from "./helpers.js";
import { sign, testProvider } from "./testProvider.js";

/**
 * The same-moment checks against a real PostgreSQL, because an in-memory stand-in cannot prove them.
 * Runs in CI with a throwaway database (RACE_TEST=1 and DATABASE_URL). Skipped everywhere else.
 */
describe.skipIf(process.env.RACE_TEST !== "1")("same-moment requests on a real database", () => {
  const sent: string[] = [];
  let db: Db;
  let app: ReturnType<typeof createApp>;

  beforeAll(() => {
    db = createDb();
    app = createApp({
      db,
      config: testConfig,
      log: () => undefined,
      sendLoginCode: async (_to, code) => {
        sent.push(code);
      },
      sendContactMessage: async () => undefined,
    });
  });

  afterAll(async () => {
    await db.$disconnect();
  });

  it("compares at most 5 guesses out of 60", async () => {
    const email = "race-guess@example.com";
    await request(app).post("/v1/auth/request-code").send({ email }).expect(204);
    const code = sent[sent.length - 1] ?? "";
    const wrong = code === "000000" ? "111111" : "000000";
    const answers = await Promise.all(
      Array.from({ length: 60 }, () => request(app).post("/v1/auth/verify").send({ email, code: wrong })),
    );
    expect(answers.filter((r) => r.status === 400)).toHaveLength(5);
    expect(answers.filter((r) => r.status === 429)).toHaveLength(55);
    await request(app).post("/v1/auth/verify").send({ email, code }).expect(429);
  });

  it("sends at most 5 codes out of 20 requests", async () => {
    const before = sent.length;
    const email = "race-codes@example.com";
    await Promise.all(Array.from({ length: 20 }, () => request(app).post("/v1/auth/request-code").send({ email })));
    expect(sent.length - before).toBeLessThanOrEqual(5);
  });

  it("keeps all 20 deposits and never goes below zero", async () => {
    const email = "race-goal@example.com";
    await request(app).post("/v1/auth/request-code").send({ email }).expect(204);
    const verified = await request(app)
      .post("/v1/auth/verify")
      .send({ email, code: sent[sent.length - 1] ?? "" })
      .expect(200);
    const signup = await request(app)
      .post("/v1/auth/signup")
      .send({ signupToken: verified.body.signupToken, ageConfirmed: true, acceptedTerms: true, acceptedFinancial: true, locale: "he" })
      .expect(201);
    const auth = { Authorization: `Bearer ${signup.body.token as string}` };
    const goal = await request(app)
      .post("/v1/goals")
      .set(auth)
      .send({ name: "Trip", targetAgorot: 100000, targetDate: null })
      .expect(201);
    const url = `/v1/goals/${goal.body.id as string}/deposit`;
    const saved = async () => (await request(app).get("/v1/goals").set(auth).expect(200)).body.items[0].savedAgorot as number;
    await Promise.all(Array.from({ length: 20 }, () => request(app).post(url).set(auth).send({ amountAgorot: 100 }).expect(200)));
    expect(await saved()).toBe(2000);
    // 30 withdrawals of 100 from 2000: exactly 20 can succeed.
    const out = await Promise.all(Array.from({ length: 30 }, () => request(app).post(url).set(auth).send({ amountAgorot: -100 })));
    expect(out.filter((r) => r.status === 200)).toHaveLength(20);
    expect(await saved()).toBe(0);
  });

  const newUser = () =>
    db.user.create({ data: { email: `race-${randomUUID()}@example.com`, ageConfirmedAt: new Date() } });
  const started = Date.now() - 60 * 60 * 1000;
  const billingEvent = (userId: string, providerRef: string, over: Partial<BillingEvent> = {}): BillingEvent => ({
    eventId: randomUUID(),
    occurredAt: new Date(started),
    userId,
    providerRef,
    plan: "pro",
    period: "monthly",
    priceAgorot: 2490,
    currency: "ILS",
    status: "active",
    paidUntil: new Date(started + 30 * 24 * 60 * 60 * 1000),
    cancelAtPeriodEnd: false,
    kind: "payment",
    amountAgorot: 2490,
    ...over,
  });
  const rows = async (userId: string) => ({
    memberships: await db.membership.findMany({ where: { userId } }),
    events: await db.paymentEvent.findMany({ where: { userId } }),
  });

  it("stores one row for 20 copies of one event at the same moment", async () => {
    const user = await newUser();
    const event = billingEvent(user.id, randomUUID());
    const results = await Promise.all(Array.from({ length: 20 }, () => applyEvent(db, "test", event)));
    expect(results.filter((r) => r === "applied")).toHaveLength(1);
    expect(results.filter((r) => r === "repeated")).toHaveLength(19);
    const after = await rows(user.id);
    expect(after.memberships).toHaveLength(1);
    expect(after.events).toHaveLength(1);
  });

  it("ends in the newest state for 20 different events at once, in mixed order", async () => {
    const user = await newUser();
    const ref = randomUUID();
    const events = Array.from({ length: 20 }, (_, i) =>
      billingEvent(user.id, ref, { occurredAt: new Date(started + i * 1000), priceAgorot: 2000 + i }),
    );
    // 7 and 20 have no common divisor, so every event appears once, in a mixed order.
    await Promise.all(events.map((_, i) => applyEvent(db, "test", events[(i * 7 + 3) % 20]!)));
    const after = await rows(user.id);
    expect(after.memberships).toHaveLength(1);
    expect(after.events).toHaveLength(20);
    expect(after.memberships[0]?.priceAgorot).toBe(2019);
  });

  it("lets a cancellation win within the same second, in both orders", async () => {
    for (const cancelFirst of [true, false]) {
      const user = await newUser();
      const ref = randomUUID();
      const cancel = billingEvent(user.id, ref, { cancelAtPeriodEnd: true, kind: "change", amountAgorot: null });
      const paid = billingEvent(user.id, ref, { occurredAt: new Date(Math.floor(started / 1000) * 1000 + 999) });
      cancel.occurredAt = new Date(Math.floor(started / 1000) * 1000);
      for (const event of cancelFirst ? [cancel, paid] : [paid, cancel]) await applyEvent(db, "test", event);
      expect((await rows(user.id)).memberships[0]?.cancelAtPeriodEnd).toBe(true);
    }
  });

  it("leaves no rows when the account is deleted while events arrive", async () => {
    for (let round = 0; round < 20; round += 1) {
      const user = await newUser();
      const ref = randomUUID();
      const events = Array.from({ length: 4 }, () => billingEvent(user.id, ref));
      const [results] = await Promise.all([
        Promise.all(events.map((event) => applyEvent(db, "test", event))),
        db.user.delete({ where: { id: user.id } }),
      ]);
      expect(results.every((r) => ["applied", "stale", "no_account"].includes(r))).toBe(true);
      const after = await rows(user.id);
      expect(after.memberships).toHaveLength(0);
      expect(after.events).toHaveLength(0);
    }
  });

  const appWith = (provider: ReturnType<typeof testProvider>) =>
    createApp({
      db,
      config: testConfig,
      log: () => undefined,
      sendLoginCode: async () => undefined,
      sendContactMessage: async () => undefined,
      billingProviders: [provider],
    });

  it("leaves no rows and no running renewal when deletion and payment events meet", async () => {
    const provider = testProvider();
    const billingApp = appWith(provider);
    for (let round = 0; round < 30; round += 1) {
      const user = await newUser();
      const token = await createSession(db, user.id);
      const refs = [randomUUID(), randomUUID()];
      const deliver = (providerRef: string) => {
        const { raw, headers } = sign({
          eventId: randomUUID(),
          occurredAt: new Date().toISOString(),
          userId: user.id,
          providerRef,
          paidUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        });
        return receiveNotice(db, [provider], provider.id, raw, headers);
      };
      const [deleted] = await Promise.all([
        request(billingApp).delete("/v1/me").set("Authorization", `Bearer ${token}`),
        ...refs.map(deliver),
      ]);
      expect(deleted.status).toBe(204);
      expect(await db.user.findUnique({ where: { id: user.id } })).toBeNull();
      const after = await rows(user.id);
      expect(after.memberships).toHaveLength(0);
      expect(after.events).toHaveLength(0);
      for (const ref of refs) expect(provider.stopped).toContain(ref);
    }
  }, 60_000);

  it("keeps the account, sessions and codes while the provider is down, and deletes on a second try", async () => {
    const provider = testProvider();
    const billingApp = appWith(provider);
    const user = await newUser();
    const token = await createSession(db, user.id);
    await db.loginCode.create({ data: { email: user.email, codeHash: "x", expiresAt: new Date(Date.now() + 60_000) } });
    await applyEvent(db, provider.id, billingEvent(user.id, randomUUID()));
    const counts = async () => ({
      users: await db.user.count({ where: { id: user.id } }),
      sessions: await db.session.count({ where: { userId: user.id } }),
      codes: await db.loginCode.count({ where: { email: user.email } }),
      memberships: await db.membership.count({ where: { userId: user.id } }),
    });
    const remove = () => request(billingApp).delete("/v1/me").set("Authorization", `Bearer ${token}`);
    provider.failStops = 1;
    await remove().expect(502);
    expect(await counts()).toEqual({ users: 1, sessions: 1, codes: 1, memberships: 1 });
    await remove().expect(204);
    expect(await counts()).toEqual({ users: 0, sessions: 0, codes: 0, memberships: 0 });
  });
});
