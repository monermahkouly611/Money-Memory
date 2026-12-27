import { createHash } from "node:crypto";
import { transactionInputSchema } from "@money-memory/shared";
import { z } from "zod";
import type { Db } from "../db.js";
import { NoticeRefused, type BillingEvent, type BillingProvider } from "./provider.js";

export type ApplyResult = "applied" | "stale" | "repeated" | "no_account" | "wrong_owner" | "refused";

const MINUTE_MS = 60 * 1000;
/** An event from further in the future is refused: it would block every later event. */
const MAX_AHEAD_MS = 10 * MINUTE_MS;
const MAX_PAID_AHEAD_MS = 400 * 24 * 60 * MINUTE_MS;
export const STOP_RENEWAL_TIMEOUT_MS = 10_000;

/** Positive whole agorot up to the same maximum as every other amount. */
const amount = transactionInputSchema.shape.amountAgorot;
const time = z.date().min(new Date(0));

const eventFields = z.object({
  eventId: z.string().min(1).max(500),
  occurredAt: time,
  userId: z.string().min(1).max(100),
  providerRef: z.string().min(1).max(500),
  plan: z.literal("pro"),
  period: z.enum(["monthly", "yearly"]),
  priceAgorot: amount,
  currency: z.literal("ILS"),
  status: z.enum(["active", "past_due", "expired", "refunded"]),
  paidUntil: time,
  cancelAtPeriodEnd: z.boolean(),
  kind: z.enum(["payment", "payment_failed", "refund", "change"]),
  amountAgorot: amount.nullable(),
});

const eventSchema = eventFields
  .refine((e) => e.paidUntil.getTime() - e.occurredAt.getTime() <= MAX_PAID_AHEAD_MS, "paid_too_far")
  .refine((e) => e.amountAgorot !== null || (e.kind !== "payment" && e.kind !== "refund"), "amount_missing");

/** What is needed to stop the charges of a notice whose other fields break a limit. */
const chargeSchema = eventFields.pick({ userId: true, providerRef: true, status: true, cancelAtPeriodEnd: true });

const STATUS_RANK = { active: 0, past_due: 1, expired: 2, refunded: 3 } as const;
const padded = (ms: number) => String(ms).padStart(15, "0");

/**
 * The place of an event in time, as text that compares the same everywhere: fixed width, digits and lowercase
 * hex only. Time counts in whole seconds. Within one second a refund wins, then the later paid date, then the
 * status, then a cancellation; the hash of the event id only makes the result independent of arrival order.
 */
export function eventOrder(event: BillingEvent): string {
  return [
    padded(Math.floor(event.occurredAt.getTime() / 1000) * 1000),
    event.status === "refunded" ? "1" : "0",
    padded(event.paidUntil.getTime()),
    String(STATUS_RANK[event.status]),
    event.cancelAtPeriodEnd ? "1" : "0",
    createHash("sha256").update(event.eventId).digest("hex"),
  ].join("");
}

const isForeignKeyError = (error: unknown) =>
  typeof error === "object" && error !== null && (error as { code?: unknown }).code === "P2003";

/**
 * Stores one proven event and, if it is the newest, the state it carries. All in one database transaction.
 * No person is signed in here: the user comes only from the proven event, and every query carries that id.
 */
export async function applyEvent(db: Db, providerId: string, event: BillingEvent, now = new Date()): Promise<ApplyResult> {
  const { userId, providerRef } = event;
  try {
    return await db.$transaction(async (tx): Promise<ApplyResult> => {
      // First statement: hold the account row, so it cannot be deleted while this runs.
      const owner = await tx.$queryRaw<{ id: string }[]>`SELECT "id" FROM "User" WHERE "id" = ${userId} FOR KEY SHARE`;
      if (owner.length === 0) return "no_account";
      if (event.occurredAt.getTime() > now.getTime() + MAX_AHEAD_MS) return "refused";

      const state = {
        plan: event.plan,
        period: event.period,
        priceAgorot: event.priceAgorot,
        status: event.status,
        paidUntil: event.paidUntil,
        cancelAtPeriodEnd: event.cancelAtPeriodEnd,
      };
      // lastEventOrder starts empty, so the update below always applies to a new row.
      const created = await tx.membership.createMany({
        data: { userId, provider: providerId, providerRef, ...state, lastEventOrder: "" },
        skipDuplicates: true,
      });
      const membership = await tx.membership.findFirst({ where: { provider: providerId, providerRef, userId } });
      if (!membership) return "wrong_owner";

      const stored = await tx.paymentEvent.createMany({
        data: {
          userId,
          membershipId: membership.id,
          provider: providerId,
          providerEventId: event.eventId,
          kind: event.kind,
          amountAgorot: event.amountAgorot,
          occurredAt: event.occurredAt,
        },
        skipDuplicates: true,
      });
      if (stored.count === 0) {
        // An event number seen before under another standing order must not leave a new row behind.
        if (created.count > 0) await tx.membership.deleteMany({ where: { id: membership.id, userId } });
        return "repeated";
      }

      const order = eventOrder(event);
      const updated = await tx.membership.updateMany({
        where: { id: membership.id, userId, lastEventOrder: { lt: order } },
        data: { ...state, lastEventOrder: order },
      });
      return updated.count === 0 ? "stale" : "applied";
    });
  } catch (error) {
    // The account was deleted at the same moment. Caught outside the transaction, which is already undone.
    if (isForeignKeyError(error)) return "no_account";
    throw error;
  }
}

/** Asks the provider to stop future charges, waiting at most 10 seconds. A failure logs one fixed line and throws. */
export async function stopRenewal(provider: BillingProvider, providerRef: string): Promise<void> {
  let timer: NodeJS.Timeout | undefined;
  try {
    await Promise.race([
      provider.stopRenewal(providerRef),
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error("stop_renewal_timeout")), STOP_RENEWAL_TIMEOUT_MS);
      }),
    ]);
  } catch (error) {
    console.error("stopping a renewal failed");
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * One notice from a provider. Not connected to any address.
 * Throws when the provider cannot be reached, so a later route answers 5xx and the provider tries again.
 */
export async function receiveNotice(
  db: Db,
  providers: readonly BillingProvider[],
  providerId: string,
  raw: Buffer,
  headers: Record<string, string | undefined>,
  now = new Date(),
): Promise<ApplyResult> {
  const provider = providers.find((p) => p.id === providerId);
  if (!provider) return "refused";
  let notice: BillingEvent;
  try {
    notice = await provider.readNotice(raw, headers);
  } catch (error) {
    if (error instanceof NoticeRefused) return "refused";
    throw error;
  }
  const parsed = eventSchema.safeParse(notice);
  let result: ApplyResult = "refused";
  let charge: Pick<BillingEvent, "providerRef" | "status" | "cancelAtPeriodEnd"> | undefined;
  if (parsed.success) {
    result = await applyEvent(db, provider.id, parsed.data, now);
    charge = parsed.data;
  } else {
    // Over a limit, so never stored. A deleted account must still not go on being charged.
    const readable = chargeSchema.safeParse(notice);
    if (readable.success) {
      charge = readable.data;
      const account = await db.user.findUnique({ where: { id: readable.data.userId } });
      if (!account) result = "no_account";
    }
  }
  // Money is being taken for an account that no longer exists: stop it. Nothing is stored.
  const stillRenewing = charge !== undefined && charge.status !== "expired" && !charge.cancelAtPeriodEnd;
  if (result === "no_account" && charge && stillRenewing && provider.renewalStop === "server") {
    await stopRenewal(provider, charge.providerRef);
  }
  // Someone has to look at these: money may have moved. A fixed line, without any id or amount.
  if (result === "refused" || result === "wrong_owner") console.error("a payment notice was not stored");
  return result;
}
