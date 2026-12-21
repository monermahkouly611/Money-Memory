import type { CodeMessage, CodeSender } from "./codeSender";

export interface MemorySender extends CodeSender {
  /** Last message sent to this email, if any. */
  last(email: string): CodeMessage | undefined;
  /** Total number of messages sent. */
  count(): number;
}

/** Test sender: keeps messages in memory, sends nothing. */
export function createMemorySender(): MemorySender {
  const lastByEmail = new Map<string, CodeMessage>();
  let total = 0;
  return {
    async send(message) {
      lastByEmail.set(message.email, { ...message });
      total += 1;
    },
    last(email) {
      return lastByEmail.get(email);
    },
    count() {
      return total;
    },
  };
}
