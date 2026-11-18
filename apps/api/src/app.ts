import express, { type Express } from "express";
import { HEALTH_OK } from "@money-memory/shared";

export function createApp(): Express {
  const app = express();
  app.disable("x-powered-by");

  app.get("/health", (_req, res) => {
    res.type("text/plain").send(HEALTH_OK);
  });

  return app;
}
