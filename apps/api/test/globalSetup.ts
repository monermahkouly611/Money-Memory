import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { assertSafeTestDatabase } from "./testDb";

export default function setup(): void {
  const apiDir = path.resolve(import.meta.dirname, "..");
  const envFile = path.join(apiDir, ".env");
  if (existsSync(envFile)) process.loadEnvFile(envFile);

  const testUrl = assertSafeTestDatabase(process.env.TEST_DATABASE_URL);
  execSync("pnpm exec prisma migrate deploy", {
    cwd: apiDir,
    env: { ...process.env, DATABASE_URL: testUrl },
    stdio: "ignore",
    shell: process.platform === "win32" ? "cmd.exe" : "/bin/sh",
  });
}
