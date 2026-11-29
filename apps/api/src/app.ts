import express, { type NextFunction, type Request, type Response } from "express";
import type { Config } from "./config.js";
import type { Db } from "./db.js";
import type { SendLoginCode } from "./email.js";
import { authRouter } from "./routes/auth.js";
import { entriesRouter } from "./routes/entries.js";

export interface AppDeps {
  db: Db;
  config: Config;
  sendLoginCode: SendLoginCode;
}

export function createApp({ db, config, sendLoginCode }: AppDeps) {
  const app = express();
  app.use(express.json({ limit: "50kb" }));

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

  app.use(authRouter(db, config, sendLoginCode));
  app.use(entriesRouter(db));

  // Express 5 forwards rejected async handlers here. Logs never contain request data.
  app.use((_err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error("request failed");
    res.status(500).json({ error: "server_error" });
  });

  return app;
}
