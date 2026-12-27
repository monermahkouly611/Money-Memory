import request from "supertest";
import { describe, expect, it } from "vitest";
import { salesBlockers } from "../src/billing/ready.js";
import { loadConfig } from "../src/config.js";
import { setup, signUp } from "./helpers.js";
import { testProvider } from "./testProvider.js";

const EXISTING = ["track", "bills", "limits", "answers", "data", "debts", "goals", "forecast"];
const DAY = 24 * 60 * 60 * 1000;
const env = { DATABASE_URL: "x", SESSION_SECRET: "x".repeat(20) };

async function withUsers(overrides: Parameters<typeof setup>[0] = {}) {
  const ctx = setup(overrides, { billingProviders: [testProvider()] });
  const a = await signUp(ctx, "a@example.com");
  const b = await signUp(ctx, "b@example.com");
  const userId = ctx.tables.user!.rows[0]!.id as string;
  const get = (path: string, token: string) => request(ctx.app).get(path).set("Authorization", `Bearer ${token}`);
  return { ...ctx, a, b, userId, get };
}

const addMembership = async (ctx: Awaited<ReturnType<typeof withUsers>>, over: Record<string, unknown> = {}) =>
  ctx.tables.membership!.create({
    data: {
      userId: ctx.userId,
      plan: "pro",
      period: "yearly",
      priceAgorot: 19900,
      provider: "test",
      providerRef: "secret-order-number",
      status: "active",
      paidUntil: new Date(Date.now() + 30 * DAY),
      ...over,
    },
  });

const addEvent = async (
  ctx: Awaited<ReturnType<typeof withUsers>>,
  kind: string,
  day: number,
  amountAgorot: number | null = 2490,
) =>
  ctx.tables.paymentEvent!.create({
    data: {
      userId: ctx.userId,
      membershipId: "m",
      provider: "test",
      providerEventId: `secret-event-${day}`,
      kind,
      amountAgorot,
      occurredAt: new Date(Date.UTC(2027, 0, day)),
    },
  });

describe("GET /v1/membership", () => {
  it("needs a session", async () => {
    const ctx = setup();
    await request(ctx.app).get("/v1/membership").expect(401);
    await request(ctx.app).get("/v1/membership/payments").expect(401);
  });

  it("answers free with every existing feature for a new account", async () => {
    const ctx = setup();
    const token = await signUp(ctx, "a@example.com");
    const res = await request(ctx.app).get("/v1/membership").set("Authorization", `Bearer ${token}`).expect(200);
    expect(res.body).toEqual({
      salesOpen: false,
      plan: "free",
      state: "none",
      period: null,
      priceAgorot: null,
      paidUntil: null,
      accessUntil: null,
      renews: false,
      includes: EXISTING,
    });
  });

  it("shows the person's own plan without the provider's numbers, and nothing of it to another person", async () => {
    const ctx = await withUsers({ salesOpen: true });
    await addMembership(ctx);
    const mine = await ctx.get("/v1/membership", ctx.a).expect(200);
    expect(mine.body).toMatchObject({ plan: "pro", state: "active", period: "yearly", priceAgorot: 19900, renews: true });
    expect(mine.body.accessUntil).toBe(mine.body.paidUntil);
    expect(JSON.stringify(mine.body)).not.toContain("secret-order-number");
    const theirs = await ctx.get("/v1/membership", ctx.b).expect(200);
    expect(theirs.body).toMatchObject({ plan: "free", state: "none", priceAgorot: null, paidUntil: null });
    expect(theirs.body.includes).not.toContain("forecast");
  });

  it("says that a cancelled plan does not renew", async () => {
    const ctx = await withUsers();
    await addMembership(ctx, { cancelAtPeriodEnd: true });
    const res = await ctx.get("/v1/membership", ctx.a).expect(200);
    expect(res.body).toMatchObject({ state: "ending", renews: false, salesOpen: false, includes: EXISTING });
  });
});

describe("renews with several memberships", () => {
  it("is true while any one of them still charges, not only the one that gives access longest", async () => {
    const ctx = await withUsers();
    await addMembership(ctx, { cancelAtPeriodEnd: true, paidUntil: new Date(Date.now() + 200 * DAY) });
    await addMembership(ctx, { period: "monthly", priceAgorot: 2490, providerRef: "monthly-order" });
    const res = await ctx.get("/v1/membership", ctx.a).expect(200);
    expect(res.body).toMatchObject({ state: "ending", period: "yearly", renews: true });
  });

  it("ignores ended, cancelled and unregistered ones", async () => {
    const ctx = await withUsers();
    await addMembership(ctx, { cancelAtPeriodEnd: true });
    await addMembership(ctx, { providerRef: "old", status: "expired" });
    await addMembership(ctx, { providerRef: "other", provider: "removed" });
    const res = await ctx.get("/v1/membership", ctx.a).expect(200);
    expect(res.body.renews).toBe(false);
  });
});

describe("GET /v1/membership/payments", () => {
  it("lists payments and refunds, newest first, in pages, without failed charges or provider numbers", async () => {
    const ctx = await withUsers();
    await addEvent(ctx, "payment", 1);
    await addEvent(ctx, "refund", 3, 1000);
    await addEvent(ctx, "payment_failed", 4, null);
    await addEvent(ctx, "change", 5, null);
    await addEvent(ctx, "payment", 2);
    const first = await ctx.get("/v1/membership/payments?limit=2", ctx.a).expect(200);
    expect(first.body).toMatchObject({ page: 1, limit: 2, total: 3 });
    expect(first.body.items.map((i: { kind: string; at: string }) => [i.kind, i.at.slice(0, 10)])).toEqual([
      ["refund", "2027-01-03"],
      ["payment", "2027-01-02"],
    ]);
    expect(Object.keys(first.body.items[0]).sort()).toEqual(["amountAgorot", "at", "id", "kind"]);
    expect(first.body.items[0].amountAgorot).toBe(1000);
    const second = await ctx.get("/v1/membership/payments?limit=2&page=2", ctx.a).expect(200);
    expect(second.body.items.map((i: { at: string }) => i.at.slice(0, 10))).toEqual(["2027-01-01"]);
    expect(JSON.stringify([first.body, second.body])).not.toContain("secret-event");
  });

  it("gives another person only their own empty list", async () => {
    const ctx = await withUsers();
    await addEvent(ctx, "payment", 1);
    const res = await ctx.get("/v1/membership/payments", ctx.b).expect(200);
    expect(res.body).toEqual({ items: [], page: 1, limit: 50, total: 0 });
  });

  it("refuses a bad query", async () => {
    const ctx = await withUsers();
    for (const query of ["limit=101", "limit=0", "page=0", "page=x"]) {
      const res = await ctx.get(`/v1/membership/payments?${query}`, ctx.a).expect(400);
      expect(res.body.error.code).toBe("invalid_request");
    }
  });
});

describe("opening sales", () => {
  it("is off unless the setting says true, and a wrong value stops the start", () => {
    expect(loadConfig(env).salesOpen).toBe(false);
    expect(loadConfig({ ...env, SALES_OPEN: "false" }).salesOpen).toBe(false);
    expect(loadConfig({ ...env, SALES_OPEN: "true" }).salesOpen).toBe(true);
    for (const value of ["yes", "1", "TRUE", ""]) expect(() => loadConfig({ ...env, SALES_OPEN: value })).toThrow();
  });

  it("is refused today for both reasons", () => {
    expect(salesBlockers({ salesOpen: true, providers: [] })).toEqual([
      "no payment provider is connected",
      "these features are undecided: debts, goals, forecast, ai",
    ]);
    expect(salesBlockers({ salesOpen: false, providers: [] })).toEqual([]);
    expect(salesBlockers({ salesOpen: true, providers: [testProvider()], features: [] })).toEqual([]);
  });

  it("stops the start when two providers have the same id", () => {
    expect(() => setup({}, { billingProviders: [testProvider(), testProvider()] })).toThrow(/same id/);
    expect(() => setup({}, { billingProviders: [testProvider(), testProvider({ id: "second" })] })).not.toThrow();
  });
});
