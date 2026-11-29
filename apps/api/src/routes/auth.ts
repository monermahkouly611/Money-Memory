import {
  requestCodeBodySchema,
  signupBodySchema,
  updateMeBodySchema,
  verifyCodeBodySchema,
  type VerifyCodeResponse,
} from "@money-memory/shared";
import { Router } from "express";
import type { Config } from "../config.js";
import type { Db } from "../db.js";
import {
  CODE_TTL_MS,
  DEV_CODE,
  MAX_CODES_PER_HOUR,
  MAX_CODE_ATTEMPTS,
  generateCode,
  hashCode,
  hashToken,
  safeEqualHex,
  signSignupToken,
  verifySignupToken,
} from "../auth/crypto.js";
import { createSession, requireAuth, userIdOf } from "../auth/sessions.js";
import type { SendLoginCode } from "../email.js";

export function authRouter(db: Db, config: Config, sendLoginCode: SendLoginCode): Router {
  const router = Router();

  router.post("/auth/request-code", async (req, res) => {
    const body = requestCodeBodySchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: "invalid_request" });
      return;
    }
    const { email } = body.data;
    const recent = await db.loginCode.count({
      where: { email, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } },
    });
    if (recent >= MAX_CODES_PER_HOUR) {
      res.status(429).json({ error: "too_many_requests" });
      return;
    }
    const code = config.devCodeEnabled ? DEV_CODE : generateCode();
    await db.loginCode.create({
      data: {
        email,
        codeHash: hashCode(config.sessionSecret, email, code),
        expiresAt: new Date(Date.now() + CODE_TTL_MS),
      },
    });
    if (!config.devCodeEnabled) {
      try {
        await sendLoginCode(email, code);
      } catch {
        res.status(502).json({ error: "email_failed" });
        return;
      }
    }
    // Same answer whether or not the address already has an account.
    res.status(204).end();
  });

  router.post("/auth/verify", async (req, res) => {
    const body = verifyCodeBodySchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: "invalid_request" });
      return;
    }
    const { email, code } = body.data;
    const record = await db.loginCode.findFirst({
      where: { email, usedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
    });
    if (!record) {
      res.status(400).json({ error: "invalid_code" });
      return;
    }
    if (record.attempts >= MAX_CODE_ATTEMPTS) {
      res.status(429).json({ error: "too_many_attempts" });
      return;
    }
    if (!safeEqualHex(record.codeHash, hashCode(config.sessionSecret, email, code))) {
      await db.loginCode.update({ where: { id: record.id }, data: { attempts: { increment: 1 } } });
      res.status(400).json({ error: "invalid_code" });
      return;
    }
    // Single use: only one request can flip usedAt from null.
    const claimed = await db.loginCode.updateMany({
      where: { id: record.id, usedAt: null },
      data: { usedAt: new Date() },
    });
    if (claimed.count === 0) {
      res.status(400).json({ error: "invalid_code" });
      return;
    }
    const user = await db.user.findUnique({ where: { email } });
    const response: VerifyCodeResponse = user
      ? { status: "signed_in", token: await createSession(db, user.id) }
      : { status: "consent_required", signupToken: signSignupToken(config.sessionSecret, email) };
    res.json(response);
  });

  router.post("/auth/signup", async (req, res) => {
    const body = signupBodySchema.safeParse(req.body);
    if (!body.success) {
      // Includes ageConfirmed or acceptedTerms not exactly true: signup cannot finish without them.
      res.status(400).json({ error: "invalid_request" });
      return;
    }
    const email = verifySignupToken(config.sessionSecret, body.data.signupToken);
    if (!email) {
      res.status(400).json({ error: "invalid_signup_token" });
      return;
    }
    if (await db.user.findUnique({ where: { email } })) {
      res.status(409).json({ error: "already_registered" });
      return;
    }
    const now = new Date();
    const user = await db.user.create({
      data: {
        email,
        locale: body.data.locale,
        ageConfirmedAt: now,
        consents: {
          create: [
            { type: "terms", version: config.termsVersion, acceptedAt: now },
            { type: "privacy", version: config.privacyVersion, acceptedAt: now },
          ],
        },
      },
    });
    res.status(201).json({ status: "signed_in", token: await createSession(db, user.id) });
  });

  const authed = requireAuth(db);

  router.get("/me", authed, async (_req, res) => {
    const user = await db.user.findUnique({ where: { id: userIdOf(res) } });
    if (!user) {
      res.status(404).json({ error: "not_found" });
      return;
    }
    res.json({ id: user.id, email: user.email, locale: user.locale });
  });

  router.patch("/me", authed, async (req, res) => {
    const body = updateMeBodySchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: "invalid_request" });
      return;
    }
    const user = await db.user.update({ where: { id: userIdOf(res) }, data: { locale: body.data.locale } });
    res.json({ id: user.id, email: user.email, locale: user.locale });
  });

  router.post("/auth/logout", authed, async (req, res) => {
    const token = (req.header("authorization") ?? "").replace(/^Bearer /, "");
    await db.session.deleteMany({ where: { tokenHash: hashToken(token), userId: userIdOf(res) } });
    res.status(204).end();
  });

  /** Delete account: all rows of the user go (cascade). */
  router.delete("/me", authed, async (_req, res) => {
    await db.user.delete({ where: { id: userIdOf(res) } });
    res.status(204).end();
  });

  return router;
}
