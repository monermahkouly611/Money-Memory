import { pageQuerySchema, type MembershipDto, type Page, type PaymentDto } from "@money-memory/shared";
import { Router } from "express";
import { requireAuth, userIdOf } from "../auth/sessions.js";
import { accessOf } from "../billing/access.js";
import type { BillingProvider } from "../billing/provider.js";
import type { Config } from "../config.js";
import type { Db } from "../db.js";
import { sendError } from "../http.js";

/** The paid plan of the signed-in person. The provider's numbers are never sent out. */
export function membershipRouter(db: Db, config: Config, providers: readonly BillingProvider[]): Router {
  const router = Router();
  const authed = requireAuth(db);
  const providerIds = providers.map((provider) => provider.id);

  router.get("/membership", authed, async (_req, res) => {
    const memberships = await db.membership.findMany({ where: { userId: userIdOf(res) } });
    const now = new Date();
    const access = accessOf({ salesOpen: config.salesOpen, memberships, providerIds, now });
    // Any standing order that still charges counts, not only the one that gives access longest.
    const renews = memberships.some((membership) => {
      const { state } = accessOf({ salesOpen: config.salesOpen, memberships: [membership], providerIds, now });
      return state === "active" || state === "grace";
    });
    const row = access.membership;
    const body: MembershipDto = {
      salesOpen: config.salesOpen,
      plan: access.plan,
      state: access.state,
      period: row?.period ?? null,
      priceAgorot: row?.priceAgorot ?? null,
      paidUntil: access.paidUntil?.toISOString() ?? null,
      accessUntil: access.accessUntil?.toISOString() ?? null,
      renews,
      includes: access.includes,
    };
    res.json(body);
  });

  /** Payments and refunds, newest first. Failed charges are not payments. */
  router.get("/membership/payments", authed, async (req, res) => {
    const query = pageQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 400, "invalid_request");
      return;
    }
    const { page, limit } = query.data;
    const where = { userId: userIdOf(res), kind: { in: ["payment" as const, "refund" as const] } };
    const [rows, total] = await Promise.all([
      db.paymentEvent.findMany({
        where,
        orderBy: [{ occurredAt: "desc" }, { id: "asc" }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.paymentEvent.count({ where }),
    ]);
    const body: Page<PaymentDto> = {
      items: rows.map((row) => ({
        id: row.id,
        kind: row.kind === "refund" ? "refund" : "payment",
        // The database requires an amount for these two kinds.
        amountAgorot: row.amountAgorot ?? 0,
        at: row.occurredAt.toISOString(),
      })),
      page,
      limit,
      total,
    };
    res.json(body);
  });

  return router;
}
