import type { NextFunction, Request, Response } from "express";
import type { Db } from "../db.js";
import { SESSION_TTL_MS, hashToken, newSessionToken } from "./crypto.js";

export async function createSession(db: Db, userId: string): Promise<string> {
  const token = newSessionToken();
  await db.session.create({
    data: { userId, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + SESSION_TTL_MS) },
  });
  return token;
}

/** Rejects requests without a valid session. Puts the signed-in user's id on `res.locals.userId`. */
export function requireAuth(db: Db) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const header = req.header("authorization") ?? "";
    const match = /^Bearer (\S+)$/.exec(header);
    if (!match?.[1]) {
      res.status(401).json({ error: "unauthorized" });
      return;
    }
    const session = await db.session.findUnique({ where: { tokenHash: hashToken(match[1]) } });
    if (!session || session.expiresAt.getTime() <= Date.now()) {
      res.status(401).json({ error: "unauthorized" });
      return;
    }
    res.locals.userId = session.userId;
    next();
  };
}

export function userIdOf(res: Response): string {
  const id: unknown = res.locals.userId;
  if (typeof id !== "string") throw new Error("requireAuth missing");
  return id;
}
