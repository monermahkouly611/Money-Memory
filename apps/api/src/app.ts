import express, { type NextFunction, type Request, type Response } from "express";
import type { BillingProvider } from "./billing/provider.js";
import { assertUniqueProviders } from "./billing/ready.js";
import type { Config } from "./config.js";
import type { Db } from "./db.js";
import type { SendContactMessage, SendLoginCode } from "./email.js";
import { sendError } from "./http.js";
import { createRateLimiter } from "./rateLimit.js";
import { authRouter } from "./routes/auth.js";
import { contactRouter } from "./routes/contact.js";
import { LEGAL_CSP, parseLang, renderLegalPage } from "./legal/render.js";
import { entriesRouter } from "./routes/entries.js";
import { membershipRouter } from "./routes/membership.js";
import { planRouter } from "./routes/plan.js";

export interface AppDeps {
  db: Db;
  config: Config;
  sendLoginCode: SendLoginCode;
  sendContactMessage: SendContactMessage;
  /** Where request log lines go. Tests pass a no-op. */
  log?: (line: string) => void;
  /** Payment providers that count. None is connected today. */
  billingProviders?: readonly BillingProvider[];
}

export function createApp({
  db,
  config,
  sendLoginCode,
  sendContactMessage,
  log = console.log,
  billingProviders = [],
}: AppDeps) {
  assertUniqueProviders(billingProviders);
  const app = express();
  app.disable("x-powered-by");
  if (config.trustProxyHops !== null) app.set("trust proxy", config.trustProxyHops);
  const limiter = createRateLimiter({ enabled: config.trustProxyHops !== null });

  // Request log: method, route pattern, status and duration only. The route pattern (for example
  // /v1/obligations/:id) never holds ids, query strings, bodies, headers, names, amounts, emails, codes or tokens.
  app.use((req, res, next) => {
    const started = Date.now();
    res.on("finish", () => {
      const pattern = req.route ? `${req.baseUrl}${String(req.route.path)}` : "unmatched";
      log(`${req.method} ${pattern} ${res.statusCode} ${Date.now() - started}ms`);
    });
    next();
  });

  // Basic security headers. The API only returns JSON, so it is never framed or sniffed, and nothing is cached.
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Strict-Transport-Security", "max-age=31536000");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Cache-Control", "no-store");
    next();
  });

  app.use(express.json({ limit: "100kb" }));

  // The mobile app is not a browser, but Expo web and tools may call from other origins.
  app.use((req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "authorization, content-type");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    if (req.method === "OPTIONS") {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get("/health", (_req, res) => {
    res.type("text/plain").send("ok");
  });

  // Public legal and account-deletion pages for the app's sign-up screen and the app stores. HTML, no cookies, no scripts.
  for (const doc of ["privacy", "terms", "accessibility", "delete-account"] as const) {
    app.get(`/${doc}`, (req, res) => {
      res.setHeader("Content-Security-Policy", LEGAL_CSP);
      res.setHeader("Cache-Control", "public, max-age=300");
      res.type("text/html; charset=utf-8").send(
        renderLegalPage(doc, parseLang(req.query.lang), {
          legal: config.legal,
          termsVersion: config.termsVersion,
          privacyVersion: config.privacyVersion,
        }),
      );
    });
  }

  // Version 1 of the API. A breaking change gets /v2; the old version keeps working until the app moves.
  app.use("/v1", authRouter(db, config, sendLoginCode, limiter, billingProviders));
  app.use("/v1", entriesRouter(db));
  app.use("/v1", planRouter(db));
  app.use("/v1", membershipRouter(db, config, billingProviders));
  app.use("/v1", contactRouter(db, config, sendContactMessage, limiter));

  app.use((_req, res) => {
    sendError(res, 404, "not_found");
  });

  // Express 5 forwards rejected async handlers here. Logs never contain request data.
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const status = typeof err === "object" && err !== null && "status" in err ? Number((err as { status: unknown }).status) : 500;
    if (status === 413) {
      sendError(res, 413, "payload_too_large");
      return;
    }
    if (status === 400) {
      // Broken JSON from body-parser.
      sendError(res, 400, "invalid_request");
      return;
    }
    console.error("request failed");
    sendError(res, 500, "server_error");
  });

  return app;
}
