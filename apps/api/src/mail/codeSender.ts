export interface CodeMessage {
  email: string;
  code: string;
}

/** Delivers a one-time sign-in code to an email address. */
export interface CodeSender {
  send(message: CodeMessage): Promise<void>;
}
