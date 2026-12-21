import { existsSync } from "node:fs";
import { apiEnvSchema } from "@money-memory/shared";
import { createApp } from "./app";
import { createPrismaClient } from "./db";
import { createDevFileSender } from "./mail/devFileSender";

// tsx does not load .env by itself; Node 22 can (no extra package).
if (existsSync(".env")) process.loadEnvFile();

const env = apiEnvSchema.parse(process.env);

if (
  env.NODE_ENV === "production" &&
  (env.EMAIL_PROVIDER === "dev-file" || env.EMAIL_PROVIDER === "test")
) {
  // dev-file and test senders must never run in production.
  throw new Error("EMAIL_PROVIDER is not allowed in production");
}

const app = createApp({
  prisma: createPrismaClient(env.DATABASE_URL),
  codeSender: createDevFileSender(),
  now: () => new Date(),
  env,
});

app.listen(env.PORT, () => {
  console.log(JSON.stringify({ msg: "api listening", port: env.PORT }));
});
