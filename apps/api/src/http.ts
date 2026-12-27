import type { Response } from "express";

/** Every error answer has the same shape: { error: { code, message } }. The code is for programs, the message is for developers. */
const MESSAGES: Record<string, string> = {
  invalid_request: "The request is not valid.",
  invalid_code: "The code is wrong or expired.",
  invalid_signup_token: "The sign-up token is not valid or expired.",
  unauthorized: "Sign in is required.",
  not_found: "Not found.",
  already_registered: "This email is already registered.",
  too_many_requests: "Too many requests. Try again later.",
  too_many_attempts: "Too many attempts. Request a new code.",
  email_failed: "The email could not be sent.",
  cancel_failed: "The paid plan could not be cancelled, so the account was not deleted. Try again later.",
  contact_unavailable: "The contact form is not available right now.",
  payload_too_large: "The request is too large.",
  server_error: "Unexpected error.",
};

export function sendError(res: Response, status: number, code: string): void {
  res.status(status).json({ error: { code, message: MESSAGES[code] ?? code } });
}
