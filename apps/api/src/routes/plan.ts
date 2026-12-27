import {
  budgetInputSchema,
  categoryParamSchema,
  goalDepositSchema,
  goalInputSchema,
  pageQuerySchema,
  type BudgetDto,
  type GoalDto,
  type Page,
} from "@money-memory/shared";
import type { Budget, SavingsGoal } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import type { Db } from "../db.js";
import { requireAuth, userIdOf } from "../auth/sessions.js";
import { dbDateOf, isoOfDbDate } from "../dbDates.js";
import { sendError } from "../http.js";

const idParamsSchema = z.object({ id: z.string().uuid() });

function budgetDto(row: Budget): BudgetDto {
  return { id: row.id, category: row.category, limitAgorot: row.limitAgorot };
}

function goalDto(row: SavingsGoal): GoalDto {
  return {
    id: row.id,
    name: row.name,
    targetAgorot: row.targetAgorot,
    savedAgorot: row.savedAgorot,
    targetDate: row.targetDate ? isoOfDbDate(row.targetDate) : null,
  };
}

/** Plan screen: monthly limits per category and savings goals. */
/** The most a savings goal can hold; fits the database integer column. */
const MAX_SAVED_AGOROT = 2_000_000_000;

export function planRouter(db: Db): Router {
  const router = Router();
  router.use(requireAuth(db));

  // ---- budgets: one monthly limit per category ----

  router.get("/budgets", async (req, res) => {
    const query = pageQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 400, "invalid_request");
      return;
    }
    const { page, limit } = query.data;
    const where = { userId: userIdOf(res) };
    const [rows, total] = await Promise.all([
      db.budget.findMany({ where, orderBy: [{ category: "asc" }], skip: (page - 1) * limit, take: limit }),
      db.budget.count({ where }),
    ]);
    const body: Page<BudgetDto> = { items: rows.map(budgetDto), page, limit, total };
    res.json(body);
  });

  /** Create or change the limit of one category. */
  router.put("/budgets/:category", async (req, res) => {
    const params = categoryParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 404, "not_found");
      return;
    }
    const body = budgetInputSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 400, "invalid_request");
      return;
    }
    const userId = userIdOf(res);
    const { category } = params.data;
    const existing = await db.budget.findFirst({ where: { userId, category } });
    if (existing) {
      await db.budget.updateMany({ where: { id: existing.id, userId }, data: { limitAgorot: body.data.limitAgorot } });
    } else {
      await db.budget.create({ data: { userId, category, limitAgorot: body.data.limitAgorot } });
    }
    const row = await db.budget.findFirst({ where: { userId, category } });
    if (!row) {
      sendError(res, 404, "not_found");
      return;
    }
    res.json(budgetDto(row));
  });

  router.delete("/budgets/:category", async (req, res) => {
    const params = categoryParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 404, "not_found");
      return;
    }
    const result = await db.budget.deleteMany({ where: { userId: userIdOf(res), category: params.data.category } });
    if (result.count === 0) {
      sendError(res, 404, "not_found");
      return;
    }
    res.status(204).end();
  });

  // ---- savings goals ----

  router.get("/goals", async (req, res) => {
    const query = pageQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 400, "invalid_request");
      return;
    }
    const { page, limit } = query.data;
    const where = { userId: userIdOf(res) };
    const [rows, total] = await Promise.all([
      db.savingsGoal.findMany({
        where,
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.savingsGoal.count({ where }),
    ]);
    const body: Page<GoalDto> = { items: rows.map(goalDto), page, limit, total };
    res.json(body);
  });

  router.post("/goals", async (req, res) => {
    const body = goalInputSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 400, "invalid_request");
      return;
    }
    const row = await db.savingsGoal.create({
      data: {
        userId: userIdOf(res),
        name: body.data.name,
        targetAgorot: body.data.targetAgorot,
        targetDate: body.data.targetDate ? dbDateOf(body.data.targetDate) : null,
      },
    });
    res.status(201).json(goalDto(row));
  });

  router.put("/goals/:id", async (req, res) => {
    const params = idParamsSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 404, "not_found");
      return;
    }
    const body = goalInputSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 400, "invalid_request");
      return;
    }
    const userId = userIdOf(res);
    const result = await db.savingsGoal.updateMany({
      where: { id: params.data.id, userId },
      data: {
        name: body.data.name,
        targetAgorot: body.data.targetAgorot,
        targetDate: body.data.targetDate ? dbDateOf(body.data.targetDate) : null,
      },
    });
    const row = result.count ? await db.savingsGoal.findFirst({ where: { id: params.data.id, userId } }) : null;
    if (!row) {
      sendError(res, 404, "not_found");
      return;
    }
    res.json(goalDto(row));
  });

  router.delete("/goals/:id", async (req, res) => {
    const params = idParamsSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 404, "not_found");
      return;
    }
    const result = await db.savingsGoal.deleteMany({ where: { id: params.data.id, userId: userIdOf(res) } });
    if (result.count === 0) {
      sendError(res, 404, "not_found");
      return;
    }
    res.status(204).end();
  });

  /** "Move 100" puts money into the goal; a negative amount takes it back. It never goes below zero. */
  router.post("/goals/:id/deposit", async (req, res) => {
    const params = idParamsSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 404, "not_found");
      return;
    }
    const body = goalDepositSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 400, "invalid_request");
      return;
    }
    const userId = userIdOf(res);
    const outcome = await db.$transaction(async (tx) => {
      const row = await tx.savingsGoal.findFirst({ where: { id: params.data.id, userId } });
      if (!row) return "not_found" as const;
      // The database adds the amount and checks the limits in one step, so two deposits at once both count.
      const amount = body.data.amountAgorot;
      const updated = await tx.savingsGoal.updateMany({
        where: { id: row.id, userId, savedAgorot: { gte: -amount, lte: MAX_SAVED_AGOROT - amount } },
        data: { savedAgorot: { increment: amount } },
      });
      if (updated.count === 0) return "invalid" as const;
      return tx.savingsGoal.findFirst({ where: { id: row.id, userId } });
    });
    if (outcome === "not_found" || outcome === null) {
      sendError(res, 404, "not_found");
      return;
    }
    if (outcome === "invalid") {
      sendError(res, 400, "invalid_request");
      return;
    }
    res.json(goalDto(outcome));
  });

  return router;
}
