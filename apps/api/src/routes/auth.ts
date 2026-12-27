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
import { sendError } from "../http.js";
import type { RateLimiter } from "../rateLimit.js";

/** Requests per network address every 15 minutes. Generous, because many phones can share one address. */
const PER_ADDRESS = { requestCode: 20, verify: 40, signup: 20 } as const;

export function authRouter(db: Db, config: Config, sendLoginCode: SendLoginCode, limiter: RateLimiter): Router {
  const router = Router();

  router.post("/auth/request-code", limiter.limit("request-code", PER_ADDRESS.requestCode), async (req, res) => {
    const body = requestCodeBodySchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 400, "invalid_request");
      return;
    }
    const { email } = body.data;
    // Housekeeping: codes are valid for 10 minutes, so anything expired for a day is garbage; same for old sessions.
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    await db.loginCode.deleteMany({ where: { expiresAt: { lt: dayAgo } } });
    await db.session.deleteMany({ where: { expiresAt: { lt: dayAgo } } });
    const code = config.devCodeEnabled ? DEV_CODE : generateCode();
    const created = await db.loginCode.create({
      data: {
        email,
        codeHash: hashCode(config.sessionSecret, email, code),
        expiresAt: new Date(Date.now() + CODE_TTL_MS),
      },
    });
    // Counted after the row is stored: requests sent at the same moment see each other, so the limit holds.
    const recent = await db.loginCode.count({
      where: { email, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } },
    });
    if (recent > MAX_CODES_PER_HOUR) {
      await db.loginCode.deleteMany({ where: { id: created.id } });
      sendError(res, 429, "too_many_requests");
      return;
    }
    if (!config.devCodeEnabled) {
      try {
        await sendLoginCode(email, code);
      } catch {
        // The person never got this code, so it must not count towards the hourly limit.
        await db.loginCode.deleteMany({ where: { id: created.id } });
        sendError(res, 502, "email_failed");
        return;
      }
    }
    // Same answer whether or not the address already has an account.
    res.status(204).end();
  });

  router.post("/auth/verify", limiter.limit("verify", PER_ADDRESS.verify), async (req, res) => {
    const body = verifyCodeBodySchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 400, "invalid_request");
      return;
    }
    const { email, code } = body.data;
    const record = await db.loginCode.findFirst({
      where: { email, usedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
    });
    if (!record) {
      sendError(res, 400, "invalid_code");
      return;
    }
    // Take one attempt before comparing, in a single database update. Checking first and counting afterwards
    // would let many guesses sent at the same moment all pass the limit.
    const attempt = await db.loginCode.updateMany({
      where: { id: record.id, usedAt: null, attempts: { lt: MAX_CODE_ATTEMPTS } },
      data: { attempts: { increment: 1 } },
    });
    if (attempt.count === 0) {
      sendError(res, 429, "too_many_attempts");
      return;
    }
    if (!safeEqualHex(record.codeHash, hashCode(config.sessionSecret, email, code))) {
      sendError(res, 400, "invalid_code");
      return;
    }
    // Single use: only one request can flip usedAt from null.
    const claimed = await db.loginCode.updateMany({
      where: { id: record.id, usedAt: null },
      data: { usedAt: new Date() },
    });
    if (claimed.count === 0) {
      sendError(res, 400, "invalid_code");
      return;
    }
    const user = await db.user.findUnique({ where: { email } });
    const response: VerifyCodeResponse = user
      ? { status: "signed_in", token: await createSession(db, user.id) }
      : { status: "consent_required", signupToken: signSignupToken(config.sessionSecret, email) };
    res.json(response);
  });

  router.post("/auth/signup", limiter.limit("signup", PER_ADDRESS.signup), async (req, res) => {
    const body = signupBodySchema.safeParse(req.body);
    if (!body.success) {
      // Includes ageConfirmed, acceptedTerms or acceptedFinancial not exactly true: signup cannot finish without them.
      sendError(res, 400, "invalid_request");
      return;
    }
    const email = verifySignupToken(config.sessionSecret, body.data.signupToken);
    if (!email) {
      sendError(res, 400, "invalid_signup_token");
      return;
    }
    if (await db.user.findUnique({ where: { email } })) {
      sendError(res, 409, "already_registered");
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
            // The explicit financial-data consent text lives in the privacy policy, so it shares its version.
            { type: "financial", version: config.privacyVersion, acceptedAt: now },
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
      sendError(res, 404, "not_found");
      return;
    }
    res.json({ id: user.id, email: user.email, locale: user.locale });
  });

  router.patch("/me", authed, async (req, res) => {
    const body = updateMeBodySchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 400, "invalid_request");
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

  /** Ends every session of the user, this one included. */
  router.post("/auth/logout-all", authed, async (_req, res) => {
    await db.session.deleteMany({ where: { userId: userIdOf(res) } });
    res.status(204).end();
  });

  /** Delete account: all rows of the user go (cascade), and so do the sign-in codes stored for their email. */
  router.delete("/me", authed, async (_req, res) => {
    const user = await db.user.findUnique({ where: { id: userIdOf(res) } });
    if (user) await db.loginCode.deleteMany({ where: { email: user.email } });
    await db.user.delete({ where: { id: userIdOf(res) } });
    res.status(204).end();
  });

  return router;
}
