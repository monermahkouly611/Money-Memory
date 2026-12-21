import type { NextFunction, Request, Response } from "express";
import type { PrismaClient } from "@prisma/client";
import { sendError } from "../errors";
import { hashToken } from "./sessions";

/** Reads the signed-in user id set by requireAuth. Throws if used on an open route. */
export function getUserId(res: Response): string {
  const value: unknown = res.locals.userId;
  if (typeof value !== "string") throw new Error("requireAuth missing");
  return value;
}

/** Reads the current session id set by requireAuth. */
export function getSessionId(res: Response): string {
  const value: unknown = res.locals.sessionId;
  if (typeof value !== "string") throw new Error("requireAuth missing");
  return value;
}

/** Requires `Authorization: Bearer <token>` with a live session. */
export function requireAuth(prisma: PrismaClient, now: () => Date) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const header = req.headers.authorization;
    const match = header ? /^Bearer (\S+)$/.exec(header) : null;
    const token = match?.[1];
    if (!token) {
      sendError(res, 401, "unauthorized");
      return;
    }
    prisma.session
      .findFirst({
        where: { tokenHash: hashToken(token), expiresAt: { gt: now() } },
        select: { id: true, userId: true },
      })
      .then((session) => {
        if (!session) {
          sendError(res, 401, "unauthorized");
          return;
        }
        res.locals.userId = session.userId;
        res.locals.sessionId = session.id;
        next();
      })
      .catch(next);
  };
}
