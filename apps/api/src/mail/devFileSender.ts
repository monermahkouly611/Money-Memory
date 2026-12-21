import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { CodeSender } from "./codeSender";

/** Dev-only sender: writes the latest code to a git-ignored file. Never logs it. */
export function createDevFileSender(dir = path.resolve(process.cwd(), ".dev-outbox")): CodeSender {
  return {
    async send({ email, code }) {
      await mkdir(dir, { recursive: true });
      await writeFile(
        path.join(dir, "latest.txt"),
        `To: ${email}\nCode: ${code}\nExpires in 10 minutes\n`,
        "utf8",
      );
    },
  };
}
