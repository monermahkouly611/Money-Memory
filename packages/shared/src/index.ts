import { z } from "zod";

/** Body returned by GET /health. */
export const HEALTH_OK = "ok";

/** Validates the environment variables the api needs at startup (fail fast). */
export const apiEnvSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
});

export type ApiEnv = z.infer<typeof apiEnvSchema>;
