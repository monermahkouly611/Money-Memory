/** A made-up payment provider for tests. It lives here, outside the server build, so it cannot be started. */
import { createHmac, timingSafeEqual } from "node:crypto";
import { NoticeRefused, type BillingEvent, type BillingProvider } from "../src/billing/provider.js";

const SECRET = "test-provider-secret";

/** What this provider sends. It holds personal and card details that must go no further than readNotice. */
export interface TestNotice {
  eventId?: string;
  paymentNumber?: string;
  occurredAt: string;
  userId: string;
  providerRef: string;
  period?: "monthly" | "yearly";
  priceAgorot?: number;
  currency?: string;
  status?: BillingEvent["status"];
  paidUntil: string;
  cancelAtPeriodEnd?: boolean;
  kind?: BillingEvent["kind"];
  amountAgorot?: number | null;
  payerName?: string;
  payerPhone?: string;
  payerEmail?: string;
  cardDigits?: string;
  cardExpiry?: string;
}

export function sign(notice: TestNotice): { raw: Buffer; headers: Record<string, string> } {
  const raw = Buffer.from(JSON.stringify(notice));
  return { raw, headers: { "x-test-signature": createHmac("sha256", SECRET).update(raw).digest("hex") } };
}

function eventIdOf(n: TestNotice, event: Omit<BillingEvent, "eventId">): string {
  if (n.eventId !== undefined) return n.eventId;
  if (n.paymentNumber !== undefined && event.kind !== "change") return `${n.paymentNumber}:${event.kind}`;
  const { providerRef, status, paidUntil, cancelAtPeriodEnd, period, priceAgorot } = event;
  return [providerRef, n.occurredAt, status, paidUntil.toISOString(), cancelAtPeriodEnd, period, priceAgorot].join("|");
}

export function testProvider({ id = "test", renewalStop = "server" }: { id?: string; renewalStop?: "server" | "store" } = {}) {
  const provider = {
    id,
    renewalStop,
    /** Every providerRef that was asked to stop, in order. */
    stopped: [] as string[],
    /** How many of the next stop calls fail. */
    failStops: 0,
    /** The provider cannot be reached to prove a notice. */
    down: false,
    /** Runs during a stop call, to let a test do something at that moment. */
    onStop: undefined as ((providerRef: string) => Promise<void>) | undefined,
    async readNotice(raw: Buffer, headers: Record<string, string | undefined>): Promise<BillingEvent> {
      const given = Buffer.from(headers["x-test-signature"] ?? "", "hex");
      const expected = createHmac("sha256", SECRET).update(raw).digest();
      if (given.length !== expected.length || !timingSafeEqual(given, expected)) throw new NoticeRefused();
      if (provider.down) throw new Error("provider_unreachable");
      const n = JSON.parse(raw.toString("utf8")) as TestNotice;
      const event = {
        occurredAt: new Date(n.occurredAt),
        userId: n.userId,
        providerRef: n.providerRef,
        plan: "pro" as const,
        period: n.period ?? "monthly",
        priceAgorot: n.priceAgorot ?? 2490,
        currency: (n.currency ?? "ILS") as "ILS",
        status: n.status ?? "active",
        paidUntil: new Date(n.paidUntil),
        cancelAtPeriodEnd: n.cancelAtPeriodEnd ?? false,
        kind: n.kind ?? "payment",
        amountAgorot: n.amountAgorot === undefined ? 2490 : n.amountAgorot,
      };
      return { eventId: eventIdOf(n, event), ...event };
    },
    async stopRenewal(providerRef: string): Promise<void> {
      await provider.onStop?.(providerRef);
      if (provider.failStops > 0) {
        provider.failStops -= 1;
        throw new Error("provider_unreachable");
      }
      provider.stopped.push(providerRef);
    },
  };
  return provider satisfies BillingProvider;
}
