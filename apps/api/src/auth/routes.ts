import { Router } from "express";
import {
  requestCodeBodySchema,
  verifyCodeBodySchema,
  type VerifyCodeResponse,
} from "@money-memory/shared";
import type { AppDeps } from "../app";
import { ApiError, asyncHandler, sendError } from "../errors";
import { MAX_ATTEMPTS, hashCode, hashesEqual, issueCode } from "./codes";
import { getSessionId, getUserId, requireAuth } from "./requireAuth";
import { createSession } from "./sessions";

export function createAuthRouter(deps: AppDeps): Router {
  const { prisma, codeSender, now, env } = deps;
  const router = Router();

  router.post(
    "/auth/request-code",
    asyncHandler(async (req, res) => {
      const body = requestCodeBodySchema.safeParse(req.body);
      if (!body.success) {
        sendError(res, 400, "invalid_request");
        return;
      }
      await issueCode(prisma, codeSender, env.SESSION_SECRET, body.data.email, now());
      // Same answer whether the user exists, the code was sent or throttled.
      res.status(202).json({});
    }),
  );

  router.post(
    "/auth/verify-code",
    asyncHandler(async (req, res) => {
      const parsed = verifyCodeBodySchema.safeParse(req.body);
      if (!parsed.success) {
        sendError(res, 400, "invalid_request");
        return;
      }
      const { email, code, signup } = parsed.data;
      const at = now();

      const row = await prisma.loginCode.findFirst({
        where: { email, usedAt: null },
        orderBy: { createdAt: "desc" },
      });
      if (!row) throw new ApiError(400, "code_invalid");
      if (row.expiresAt <= at) throw new ApiError(400, "code_expired");
      if (row.attempts >= MAX_ATTEMPTS) throw new ApiError(400, "code_blocked");

      const matches = hashesEqual(row.codeHash, hashCode(env.SESSION_SECRET, email, code));
      if (!matches) {
        const updated = await prisma.loginCode.updateMany({
          where: { id: row.id, usedAt: null, attempts: { lt: MAX_ATTEMPTS } },
          data: { attempts: { increment: 1 } },
        });
        if (updated.count === 0 || row.attempts + 1 >= MAX_ATTEMPTS) {
          throw new ApiError(400, "code_blocked");
        }
        throw new ApiError(400, "code_invalid");
      }

      const markUsed = async (db: Pick<typeof prisma, "loginCode">): Promise<void> => {
        const used = await db.loginCode.updateMany({
          where: { id: row.id, usedAt: null },
          data: { usedAt: at },
        });
        if (used.count !== 1) throw new ApiError(400, "code_invalid");
      };

      const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
      let token: string;
      if (existing) {
        token = await prisma.$transaction(async (tx) => {
          await markUsed(tx);
          return createSession(tx, existing.id, at);
        });
      } else {
        if (!signup) throw new ApiError(409, "signup_required");
        token = await prisma.$transaction(async (tx) => {
          await markUsed(tx);
          const user = await tx.user.create({
            data: { email, locale: signup.locale ?? "he", ageConfirmedAt: at, createdAt: at },
          });
          await tx.consent.createMany({
            data: [
              { userId: user.id, type: "terms", version: env.TERMS_VERSION, acceptedAt: at },
              { userId: user.id, type: "privacy", version: env.PRIVACY_VERSION, acceptedAt: at },
            ],
          });
          return createSession(tx, user.id, at);
        });
      }
      const response: VerifyCodeResponse = { token };
      res.status(200).json(response);
    }),
  );

  router.post(
    "/auth/sign-out",
    requireAuth(prisma, now),
    asyncHandler(async (_req, res) => {
      await prisma.session.deleteMany({
        where: { id: getSessionId(res), userId: getUserId(res) },
      });
      res.status(204).end();
    }),
  );

  return router;
}
