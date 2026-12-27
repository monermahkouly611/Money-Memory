import { contactBodySchema } from "@money-memory/shared";
import { Router } from "express";
import { requireAuth, userIdOf } from "../auth/sessions.js";
import type { Config } from "../config.js";
import type { Db } from "../db.js";
import type { SendContactMessage } from "../email.js";
import { sendError } from "../http.js";
import type { RateLimiter } from "../rateLimit.js";

/** At most this many contact messages per signed-in user per hour. */
export const MAX_CONTACT_PER_HOUR = 3;
const HOUR_MS = 60 * 60 * 1000;
/** Requests per network address every 15 minutes, on top of the limit per account. */
const PER_ADDRESS = 20;

/**
 * Contact form. Only signed-in people can write, so the reply-to address is a verified account email and
 * the limit is per account. The message is not stored: it is passed to the email provider and dropped.
 * The send times live in memory only (one instance on Render); a restart clears them, which is acceptable.
 */
export function contactRouter(
  db: Db,
  config: Config,
  sendContactMessage: SendContactMessage,
  limiter: RateLimiter,
): Router {
  const router = Router();
  const sentAt = new Map<string, number[]>();

  router.post("/contact", limiter.limit("contact", PER_ADDRESS), requireAuth(db), async (req, res) => {
    const body = contactBodySchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 400, "invalid_request");
      return;
    }
    if (!config.contactTo) {
      sendError(res, 503, "contact_unavailable");
      return;
    }
    const userId = userIdOf(res);
    const now = Date.now();
    const recent = (sentAt.get(userId) ?? []).filter((time) => now - time < HOUR_MS);
    if (recent.length >= MAX_CONTACT_PER_HOUR) {
      sentAt.set(userId, recent);
      sendError(res, 429, "too_many_requests");
      return;
    }
    const user = await db.user.findUnique({ where: { id: userId } });
    if (!user) {
      sendError(res, 404, "not_found");
      return;
    }
    try {
      await sendContactMessage({ replyTo: user.email, message: body.data.message });
    } catch {
      sendError(res, 502, "email_failed");
      return;
    }
    recent.push(now);
    sentAt.set(userId, recent);
    res.status(204).end();
  });

  return router;
}
