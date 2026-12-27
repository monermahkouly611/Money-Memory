import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { applyEvent, eventOrder, receiveNotice, stopRenewal } from "../src/billing/apply.js";
import type { Db } from "../src/db.js";
import { createFakeDb } from "./fakeDb.js";
import { sign, testProvider, type TestNotice } from "./testProvider.js";

const NOW = new Date("2027-02-01T10:00:00.000Z");
const USER = "user-a";

function setupBilling(provider = testProvider()) {
  const fake = createFakeDb();
  fake.tables.user!.rows.push({ id: USER }, { id: "user-b" });
  const send = (notice: TestNotice, providerId = provider.id) => {
    const { raw, headers } = sign(notice);
    return receiveNotice(fake.db, [provider], providerId, raw, headers, NOW);
  };
  const memberships = () => fake.tables.membership!.rows;
  const events = () => fake.tables.paymentEvent!.rows;
  return { ...fake, provider, send, memberships, events };
}

const notice = (over: Partial<TestNotice> = {}): TestNotice => ({
  eventId: "e1",
  occurredAt: "2027-01-01T10:00:00.000Z",
  userId: USER,
  providerRef: "order-1",
  paidUntil: "2027-02-01T10:00:00.000Z",
  ...over,
});

const started = notice();
const renewed = notice({ eventId: "e2", occurredAt: "2027-01-10T10:00:00.000Z", paidUntil: "2027-03-01T10:00:00.000Z" });
const failed = notice({
  eventId: "e3",
  occurredAt: "2027-01-11T10:00:00.000Z",
  paidUntil: "2027-03-01T10:00:00.000Z",
  status: "past_due",
  kind: "payment_failed",
  amountAgorot: null,
});
const cancelled = notice({
  eventId: "e4",
  occurredAt: "2027-01-12T10:00:00.000Z",
  paidUntil: "2027-03-01T10:00:00.000Z",
  cancelAtPeriodEnd: true,
  kind: "change",
  amountAgorot: null,
});
const refunded = notice({
  eventId: "e5",
  occurredAt: "2027-01-13T10:00:00.000Z",
  paidUntil: "2027-03-01T10:00:00.000Z",
  status: "refunded",
  kind: "refund",
});

function orders<T>(items: T[]): T[][] {
  if (items.length <= 1) return [items];
  return items.flatMap((item, i) => orders([...items.slice(0, i), ...items.slice(i + 1)]).map((rest) => [item, ...rest]));
}

/** What the membership row says, without ids and write times. */
function stateOf(row: Record<string, unknown> | undefined) {
  const { userId, provider, providerRef, plan, period, priceAgorot, status, paidUntil, cancelAtPeriodEnd, lastEventOrder } =
    row ?? {};
  return { userId, provider, providerRef, plan, period, priceAgorot, status, paidUntil, cancelAtPeriodEnd, lastEventOrder };
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("payment events", () => {
  it.each([1, 2, 20])("stores one row and one change for the same event sent %i times at once", async (times) => {
    const ctx = setupBilling();
    const results = await Promise.all(Array.from({ length: times }, () => ctx.send(started)));
    expect(results.filter((r) => r === "applied")).toHaveLength(1);
    expect(results.filter((r) => r === "repeated")).toHaveLength(times - 1);
    expect(ctx.memberships()).toHaveLength(1);
    expect(ctx.events()).toHaveLength(1);
  });

  it.each([
    ["ends refunded", [started, renewed, failed, cancelled, refunded], "refunded", false],
    ["ends cancelled", [started, renewed, failed, cancelled], "active", true],
  ] as const)("%s in whatever order the events arrive", async (_name, list, status, cancelAtPeriodEnd) => {
    const seen = new Set<string>();
    for (const order of orders<TestNotice>([...list])) {
      const ctx = setupBilling();
      for (const n of order) await ctx.send(n);
      expect(ctx.events()).toHaveLength(list.length);
      expect(ctx.memberships()[0]).toMatchObject({ status, cancelAtPeriodEnd });
      seen.add(JSON.stringify(stateOf(ctx.memberships()[0])));
    }
    expect(seen.size).toBe(1);
  });

  it("keeps an old event in the history without changing the state", async () => {
    const ctx = setupBilling();
    await ctx.send(renewed);
    expect(await ctx.send(started)).toBe("stale");
    expect(ctx.events()).toHaveLength(2);
    expect(ctx.memberships()[0]?.paidUntil).toEqual(new Date(renewed.paidUntil));
  });

  const second = (over: Partial<TestNotice>) => notice({ occurredAt: "2027-01-20T10:00:00.400Z", ...over });
  it.each([
    ["a refund over a later paid date", { status: "refunded", kind: "refund" }, { paidUntil: "2027-09-01T00:00:00.000Z" }],
    ["the later paid date", { paidUntil: "2027-09-01T00:00:00.000Z" }, { occurredAt: "2027-01-20T10:00:00.900Z" }],
    ["a cancellation", { cancelAtPeriodEnd: true }, { occurredAt: "2027-01-20T10:00:00.900Z" }],
  ] as const)("lets %s win within the same second, in both orders", async (_name, winner, loser) => {
    const first = second({ eventId: "win", ...winner });
    const other = second({ eventId: "lose", ...loser });
    const results = [];
    for (const order of [[first, other], [other, first]]) {
      const ctx = setupBilling();
      for (const n of order) await ctx.send(n);
      results.push(stateOf(ctx.memberships()[0]));
    }
    expect(results[0]).toEqual(results[1]);
    expect(results[0]).toMatchObject({
      status: "status" in winner ? winner.status : "active",
      cancelAtPeriodEnd: "cancelAtPeriodEnd" in winner,
      paidUntil: new Date(first.paidUntil),
    });
  });

  it("writes the order as fixed-width digits and lowercase hex", async () => {
    const { raw, headers } = sign(started);
    const event = await testProvider().readNotice(raw, headers);
    expect(eventOrder(event)).toMatch(/^\d{15}[01]\d{15}[0-3][01][0-9a-f]{64}$/);
  });

  it("changes nothing when the standing order belongs to someone else", async () => {
    const ctx = setupBilling();
    await ctx.send(started);
    const before = stateOf(ctx.memberships()[0]);
    expect(await ctx.send({ ...refunded, userId: "user-b" })).toBe("wrong_owner");
    expect(stateOf(ctx.memberships()[0])).toEqual(before);
    expect(ctx.memberships()).toHaveLength(1);
    expect(ctx.events()).toHaveLength(1);
    expect(ctx.provider.stopped).toEqual([]);
  });

  it("leaves no new row when an event number comes again under another standing order", async () => {
    const ctx = setupBilling();
    await ctx.send(started);
    expect(await ctx.send({ ...started, providerRef: "order-2" })).toBe("repeated");
    expect(ctx.memberships()).toHaveLength(1);
  });

  it("stores nothing for an unknown account and stops its charges", async () => {
    const ctx = setupBilling();
    expect(await ctx.send(notice({ userId: "gone" }))).toBe("no_account");
    expect(await ctx.send({ ...refunded, userId: "gone" })).toBe("no_account");
    expect(ctx.memberships()).toHaveLength(0);
    expect(ctx.events()).toHaveLength(0);
    expect(ctx.provider.stopped).toEqual(["order-1", "order-1"]);
  });

  it("does not stop charges again when the event says expired or already cancelled", async () => {
    const ctx = setupBilling();
    expect(await ctx.send(notice({ userId: "gone", status: "expired" }))).toBe("no_account");
    expect(await ctx.send(notice({ userId: "gone", cancelAtPeriodEnd: true }))).toBe("no_account");
    expect(ctx.provider.stopped).toEqual([]);
  });

  it("throws when the charges of an unknown account cannot be stopped, so the provider tries again", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const ctx = setupBilling();
    ctx.provider.failStops = 1;
    await expect(ctx.send(notice({ userId: "gone" }))).rejects.toThrow("provider_unreachable");
    expect(ctx.memberships()).toHaveLength(0);
    expect(await ctx.send(notice({ userId: "gone" }))).toBe("no_account");
    expect(ctx.provider.stopped).toEqual(["order-1"]);
  });

  it("answers no_account when the account disappears while the event is stored", async () => {
    const db = {
      $transaction: async () => {
        throw Object.assign(new Error("foreign key"), { code: "P2003" });
      },
    } as unknown as Db;
    const { raw, headers } = sign(started);
    const event = await testProvider().readNotice(raw, headers);
    expect(await applyEvent(db, "test", event, NOW)).toBe("no_account");
  });

  it("refuses an event more than 10 minutes in the future", async () => {
    const ctx = setupBilling();
    const ahead = (ms: number) => notice({ occurredAt: new Date(NOW.getTime() + ms).toISOString() });
    expect(await ctx.send(ahead(10 * 60_000 + 1))).toBe("refused");
    expect(ctx.memberships()).toHaveLength(0);
    expect(await ctx.send(ahead(10 * 60_000))).toBe("applied");
  });

  it.each([
    ["a zero price", { priceAgorot: 0 }],
    ["a price with a fraction", { priceAgorot: 24.9 }],
    ["a price over the maximum", { priceAgorot: 2_000_000_001 }],
    ["a negative amount", { amountAgorot: -1 }],
    ["a payment without an amount", { amountAgorot: null }],
    ["a refund without an amount", { kind: "refund", amountAgorot: null }],
    ["another currency", { currency: "USD" }],
    ["a paid date more than 400 days ahead", { paidUntil: "2028-02-06T10:00:00.000Z" }],
    ["a date that is none", { paidUntil: "soon" }],
    ["an empty standing order number", { providerRef: "" }],
  ] as const)("refuses %s", async (_name, over) => {
    const ctx = setupBilling();
    expect(await ctx.send(notice(over))).toBe("refused");
    expect(ctx.memberships()).toHaveLength(0);
    expect(ctx.events()).toHaveLength(0);
  });

  it("refuses a false signature and an unknown provider", async () => {
    const ctx = setupBilling();
    const { raw } = sign(started);
    expect(await receiveNotice(ctx.db, [ctx.provider], "test", raw, { "x-test-signature": "00" }, NOW)).toBe("refused");
    expect(await ctx.send(started, "nobody")).toBe("refused");
    expect(await receiveNotice(ctx.db, [], "test", raw, sign(started).headers, NOW)).toBe("refused");
    expect(ctx.memberships()).toHaveLength(0);
  });

  const overLimit = [
    ["another currency", { currency: "USD" }],
    ["a paid date more than 400 days ahead", { paidUntil: "2028-03-06T10:00:00.000Z" }],
    ["a time more than 10 minutes ahead", { occurredAt: "2027-02-01T10:11:00.000Z" }],
  ] as const;

  it.each(overLimit)("stops the charges of a deleted account also for %s", async (_name, over) => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const ctx = setupBilling();
    ctx.provider.failStops = 1;
    await expect(ctx.send(notice({ ...over, userId: "gone" }))).rejects.toThrow("provider_unreachable");
    expect(await ctx.send(notice({ ...over, userId: "gone" }))).toBe("no_account");
    expect(ctx.provider.stopped).toEqual(["order-1"]);
    expect(ctx.memberships()).toHaveLength(0);
    expect(ctx.events()).toHaveLength(0);
  });

  it.each(overLimit)("logs one line without any id for an existing account and %s", async (_name, over) => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const ctx = setupBilling();
    expect(await ctx.send(notice(over))).toBe("refused");
    expect(logged.mock.calls).toEqual([["a payment notice was not stored"]]);
    expect(ctx.provider.stopped).toEqual([]);
    expect(ctx.memberships()).toHaveLength(0);
    expect(ctx.events()).toHaveLength(0);
  });

  it("logs the same line for a standing order of someone else", async () => {
    const ctx = setupBilling();
    await ctx.send(started);
    const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(await ctx.send({ ...renewed, userId: "user-b" })).toBe("wrong_owner");
    expect(logged.mock.calls).toEqual([["a payment notice was not stored"]]);
  });

  it("does not call for a deleted account when a refused notice says expired, cancelled or comes from a store", async () => {
    const ctx = setupBilling();
    expect(await ctx.send(notice({ userId: "gone", currency: "USD", status: "expired" }))).toBe("no_account");
    expect(await ctx.send(notice({ userId: "gone", currency: "USD", cancelAtPeriodEnd: true }))).toBe("no_account");
    expect(ctx.provider.stopped).toEqual([]);
    const store = setupBilling(testProvider({ renewalStop: "store" }));
    expect(await store.send(notice({ userId: "gone", currency: "USD" }))).toBe("no_account");
    expect(store.provider.stopped).toEqual([]);
  });

  it("throws when the provider cannot be reached", async () => {
    const ctx = setupBilling();
    ctx.provider.down = true;
    await expect(ctx.send(started)).rejects.toThrow("provider_unreachable");
  });

  it("tells two changes apart when the provider has no event numbers", async () => {
    const ctx = setupBilling();
    const change = { ...cancelled, eventId: undefined };
    expect(await ctx.send(change)).toBe("applied");
    expect(await ctx.send(change)).toBe("repeated");
    expect(await ctx.send({ ...change, occurredAt: "2027-01-14T10:00:00.000Z", cancelAtPeriodEnd: false })).toBe("applied");
    expect(ctx.events()).toHaveLength(2);
  });

  it("keeps none of the payer and card details, also not in results or errors", async () => {
    const private_ = {
      payerName: "Dana Levi",
      payerPhone: "050-1234567",
      payerEmail: "dana@example.com",
      cardDigits: "4580",
      cardExpiry: "11/29",
    };
    const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const ctx = setupBilling();
    const out: unknown[] = [await ctx.send(notice(private_)), await ctx.send(notice({ ...private_, currency: "USD" }))];
    ctx.provider.failStops = 1;
    out.push(await ctx.send(notice({ ...private_, userId: "gone" })).catch((error: Error) => error.message));
    ctx.provider.down = true;
    out.push(await ctx.send(notice(private_)).catch((error: Error) => error.message));
    const everything = JSON.stringify([out, ctx.memberships(), ctx.events(), logged.mock.calls]);
    for (const value of Object.values(private_)) expect(everything).not.toContain(value);
  });
});

describe("stopping a renewal", () => {
  it("gives up after 10 seconds and logs one line without any number", async () => {
    vi.useFakeTimers();
    const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const provider = testProvider();
    provider.onStop = () => new Promise(() => undefined);
    const ref = randomUUID();
    let failed = "";
    const call = stopRenewal(provider, ref).catch((error: Error) => (failed = error.message));
    await vi.advanceTimersByTimeAsync(9_999);
    expect(failed).toBe("");
    await vi.advanceTimersByTimeAsync(1);
    await call;
    expect(failed).toBe("stop_renewal_timeout");
    expect(logged.mock.calls).toEqual([["stopping a renewal failed"]]);
  });
});
