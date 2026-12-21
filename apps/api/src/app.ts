import express, { type Express } from "express";
import type { PrismaClient } from "@prisma/client";
import { HEALTH_OK } from "@money-memory/shared";
import { createAuthRouter } from "./auth/routes";
import { errorHandler } from "./errors";
import type { CodeSender } from "./mail/codeSender";
import { createMeRouter } from "./me";

export interface AppDeps {
  prisma: PrismaClient;
  codeSender: CodeSender;
  now: () => Date;
  env: {
    SESSION_SECRET: string;
    TERMS_VERSION: string;
    PRIVACY_VERSION: string;
  };
}

export function createApp(deps: AppDeps): Express {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "10kb" }));

  app.get("/health", (_req, res) => {
    res.type("text/plain").send(HEALTH_OK);
  });

  app.use(createAuthRouter(deps));
  app.use(createMeRouter(deps));

  app.use(errorHandler);
  return app;
}
