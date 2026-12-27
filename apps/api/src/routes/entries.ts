import {
  nextDueDate,
  obligationInputSchema,
  pageQuerySchema,
  parseISODate,
  transactionInputSchema,
  type ObligationDto,
  type ObligationInput,
  type Page,
  type TransactionDto,
} from "@money-memory/shared";
import type { Obligation, Transaction } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import type { Db } from "../db.js";
import { requireAuth, userIdOf } from "../auth/sessions.js";
import { dbDateOf, isoOfDbDate } from "../dbDates.js";
import { sendError } from "../http.js";

const idParamsSchema = z.object({ id: z.string().uuid() });

function obligationDto(row: Obligation): ObligationDto {
  return {
    id: row.id,
    kind: row.kind,
    name: row.name,
    amountAgorot: row.amountAgorot,
    dueDate: isoOfDbDate(row.dueDate),
    repeat: row.repeat,
    paidAt: row.paidAt ? row.paidAt.toISOString() : null,
    cancelledAt: row.cancelledAt ? row.cancelledAt.toISOString() : null,
    installmentNumber: row.installmentNumber,
    installmentTotal: row.installmentTotal,
    previousId: row.previousId,
  };
}

function transactionDto(row: Transaction): TransactionDto {
  return {
    id: row.id,
    type: row.type,
    name: row.name,
    amountAgorot: row.amountAgorot,
    date: isoOfDbDate(row.date),
    category: row.category,
  };
}

/** Columns written from a validated obligation body (missing installment fields clear the plan). */
function obligationData(input: ObligationInput) {
  return {
    kind: input.kind,
    name: input.name,
    amountAgorot: input.amountAgorot,
    repeat: input.repeat,
    dueDate: dbDateOf(input.dueDate),
    installmentNumber: input.installmentNumber ?? null,
    installmentTotal: input.installmentTotal ?? null,
  };
}

export function entriesRouter(db: Db): Router {
  const router = Router();
  router.use(requireAuth(db));

  // ---- obligations (bills, money I owe, money owed to me) ----

  router.get("/obligations", async (req, res) => {
    const query = pageQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 400, "invalid_request");
      return;
    }
    const { page, limit } = query.data;
    const where = { userId: userIdOf(res) };
    const [rows, total] = await Promise.all([
      db.obligation.findMany({
        where,
        orderBy: [{ dueDate: "asc" }, { createdAt: "asc" }, { id: "asc" }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.obligation.count({ where }),
    ]);
    const body: Page<ObligationDto> = { items: rows.map(obligationDto), page, limit, total };
    res.json(body);
  });

  router.post("/obligations", async (req, res) => {
    const body = obligationInputSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 400, "invalid_request");
      return;
    }
    const row = await db.obligation.create({
      data: { ...obligationData(body.data), userId: userIdOf(res) },
    });
    res.status(201).json(obligationDto(row));
  });

  router.put("/obligations/:id", async (req, res) => {
    const params = idParamsSchema.safeParse(req.params);
    const body = obligationInputSchema.safeParse(req.body);
    if (!params.success || !body.success) {
      if (params.success) sendError(res, 400, "invalid_request");
      else sendError(res, 404, "not_found");
      return;
    }
    const result = await db.obligation.updateMany({
      where: { id: params.data.id, userId: userIdOf(res) },
      data: obligationData(body.data),
    });
    if (result.count === 0) {
      sendError(res, 404, "not_found");
      return;
    }
    const row = await db.obligation.findFirst({ where: { id: params.data.id, userId: userIdOf(res) } });
    if (!row) {
      sendError(res, 404, "not_found");
      return;
    }
    res.json(obligationDto(row));
  });

  router.delete("/obligations/:id", async (req, res) => {
    const params = idParamsSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 404, "not_found");
      return;
    }
    const result = await db.obligation.deleteMany({ where: { id: params.data.id, userId: userIdOf(res) } });
    if (result.count === 0) {
      sendError(res, 404, "not_found");
      return;
    }
    res.status(204).end();
  });

  /**
   * Mark paid (or received). A repeating bill creates the next one; the day of month comes from the
   * first bill of the series so the 29th-31st return after short months.
   */
  router.post("/obligations/:id/done", async (req, res) => {
    const params = idParamsSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 404, "not_found");
      return;
    }
    const userId = userIdOf(res);
    const outcome = await db.$transaction(async (tx) => {
      const claimed = await tx.obligation.updateMany({
        where: { id: params.data.id, userId, paidAt: null },
        data: { paidAt: new Date() },
      });
      const row = await tx.obligation.findFirst({ where: { id: params.data.id, userId } });
      if (!row) return null;
      if (claimed.count === 0) return { row, next: null };
      if (row.repeat === "none" || row.cancelledAt) return { row, next: null };
      // The last installment closes the plan: no next payment.
      if (row.installmentTotal && (row.installmentNumber ?? 0) >= row.installmentTotal) return { row, next: null };
      // Walk back to the first bill in the series to get the anchor day.
      let anchor = row;
      for (let i = 0; i < 1000 && anchor.previousId; i += 1) {
        const prev = await tx.obligation.findFirst({ where: { id: anchor.previousId, userId } });
        if (!prev) break;
        anchor = prev;
      }
      const anchorDay = parseISODate(isoOfDbDate(anchor.dueDate))?.d ?? row.dueDate.getUTCDate();
      const next = await tx.obligation.create({
        data: {
          userId,
          kind: row.kind,
          name: row.name,
          amountAgorot: row.amountAgorot,
          repeat: row.repeat,
          installmentTotal: row.installmentTotal,
          installmentNumber: row.installmentTotal ? (row.installmentNumber ?? 0) + 1 : null,
          previousId: row.id,
          dueDate: dbDateOf(nextDueDate(anchorDay, isoOfDbDate(row.dueDate), row.repeat)),
        },
      });
      return { row, next };
    });
    if (!outcome) {
      sendError(res, 404, "not_found");
      return;
    }
    const paid = await db.obligation.findFirst({ where: { id: params.data.id, userId } });
    res.json({
      done: obligationDto(paid ?? outcome.row),
      next: outcome.next ? obligationDto(outcome.next) : null,
    });
  });

  /**
   * Undo "Mark paid": the bill is open again and the next bill it created goes away. Refused when that next
   * bill was already paid, because removing it would lose a real payment.
   */
  router.post("/obligations/:id/undo-done", async (req, res) => {
    const params = idParamsSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 404, "not_found");
      return;
    }
    const userId = userIdOf(res);
    const outcome = await db.$transaction(async (tx) => {
      const row = await tx.obligation.findFirst({ where: { id: params.data.id, userId } });
      if (!row) return "not_found" as const;
      const next = await tx.obligation.findFirst({ where: { previousId: row.id, userId } });
      if (next?.paidAt) return "next_paid" as const;
      if (next) await tx.obligation.deleteMany({ where: { id: next.id, userId, paidAt: null } });
      await tx.obligation.updateMany({ where: { id: row.id, userId }, data: { paidAt: null } });
      return { row: { ...row, paidAt: null }, removedId: next?.id ?? null };
    });
    if (outcome === "not_found") {
      sendError(res, 404, "not_found");
      return;
    }
    if (outcome === "next_paid") {
      sendError(res, 409, "next_paid");
      return;
    }
    res.json({ item: obligationDto(outcome.row), removedId: outcome.removedId });
  });

  /** Mark a subscription cancelled (it stops repeating) or bring it back (Undo). */
  for (const action of ["cancel", "restore"] as const) {
    router.post(`/obligations/:id/${action}`, async (req, res) => {
      const params = idParamsSchema.safeParse(req.params);
      if (!params.success) {
        sendError(res, 404, "not_found");
        return;
      }
      const userId = userIdOf(res);
      const row = await db.obligation.findFirst({ where: { id: params.data.id, userId } });
      if (!row) {
        sendError(res, 404, "not_found");
        return;
      }
      if (row.kind !== "subscription") {
        sendError(res, 400, "invalid_request");
        return;
      }
      await db.obligation.updateMany({
        where: { id: row.id, userId },
        data: { cancelledAt: action === "cancel" ? new Date() : null },
      });
      const updated = await db.obligation.findFirst({ where: { id: row.id, userId } });
      if (!updated) {
        sendError(res, 404, "not_found");
        return;
      }
      res.json(obligationDto(updated));
    });
  }

  // ---- transactions (income and spending) ----

  router.get("/transactions", async (req, res) => {
    const query = pageQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 400, "invalid_request");
      return;
    }
    const { page, limit } = query.data;
    const where = { userId: userIdOf(res) };
    const [rows, total] = await Promise.all([
      db.transaction.findMany({
        where,
        orderBy: [{ date: "desc" }, { createdAt: "desc" }, { id: "asc" }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.transaction.count({ where }),
    ]);
    const body: Page<TransactionDto> = { items: rows.map(transactionDto), page, limit, total };
    res.json(body);
  });

  router.post("/transactions", async (req, res) => {
    const body = transactionInputSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 400, "invalid_request");
      return;
    }
    const row = await db.transaction.create({
      data: { ...body.data, date: dbDateOf(body.data.date), userId: userIdOf(res) },
    });
    res.status(201).json(transactionDto(row));
  });

  router.put("/transactions/:id", async (req, res) => {
    const params = idParamsSchema.safeParse(req.params);
    const body = transactionInputSchema.safeParse(req.body);
    if (!params.success || !body.success) {
      if (params.success) sendError(res, 400, "invalid_request");
      else sendError(res, 404, "not_found");
      return;
    }
    const userId = userIdOf(res);
    const result = await db.transaction.updateMany({
      where: { id: params.data.id, userId },
      data: { ...body.data, date: dbDateOf(body.data.date) },
    });
    const row = result.count ? await db.transaction.findFirst({ where: { id: params.data.id, userId } }) : null;
    if (!row) {
      sendError(res, 404, "not_found");
      return;
    }
    res.json(transactionDto(row));
  });

  router.delete("/transactions/:id", async (req, res) => {
    const params = idParamsSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 404, "not_found");
      return;
    }
    const result = await db.transaction.deleteMany({ where: { id: params.data.id, userId: userIdOf(res) } });
    if (result.count === 0) {
      sendError(res, 404, "not_found");
      return;
    }
    res.status(204).end();
  });

  return router;
}
