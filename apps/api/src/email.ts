import type { Config } from "./config.js";

/** One outgoing email. Plain text only. */
export interface OutgoingEmail {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
}

/** Sends one email over HTTPS. Never logs the address, the subject or the text. */
export type EmailTransport = (email: OutgoingEmail) => Promise<void>;

type Fetch = typeof fetch;

/** A mail service that does not answer must not keep the person waiting. */
const EMAIL_TIMEOUT_MS = 10_000;

/** Resend's HTTP API. Needs EMAIL_PROVIDER_API_KEY and EMAIL_FROM on a domain verified in Resend. */
export function createResendTransport(config: Config, fetchImpl: Fetch = fetch): EmailTransport {
  return async ({ to, subject, text, replyTo }) => {
    if (!config.emailApiKey || !config.emailFrom) throw new Error("email_not_configured");
    const response = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(EMAIL_TIMEOUT_MS),
      headers: { Authorization: `Bearer ${config.emailApiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: config.emailFrom, to: [to], subject, text, ...(replyTo ? { reply_to: replyTo } : {}) }),
    });
    if (!response.ok) throw new Error(`email_provider_error_${response.status}`);
  };
}

const base64 = (value: string) => Buffer.from(value, "utf8").toString("base64");

/** RFC 2047 encoded-word, so a Hebrew or Arabic subject arrives intact. */
function encodeHeader(value: string): string {
  return /^[\x20-\x7E]*$/.test(value) ? value : `=?UTF-8?B?${base64(value)}?=`;
}

/** Refuses header values that could inject extra headers. */
function headerSafe(value: string): string {
  if (/[\r\n]/.test(value)) throw new Error("invalid_header_value");
  return value;
}

/** Builds the raw RFC 2822 message the Gmail API expects, base64url-encoded. */
export function buildGmailRaw(from: string, email: OutgoingEmail): string {
  const lines = [
    `From: ${headerSafe(from)}`,
    `To: ${headerSafe(email.to)}`,
    ...(email.replyTo ? [`Reply-To: ${headerSafe(email.replyTo)}`] : []),
    `Subject: ${encodeHeader(headerSafe(email.subject))}`,
    "MIME-Version: 1.0",
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    base64(email.text).replace(/.{76}/g, "$&\r\n"),
  ];
  return Buffer.from(lines.join("\r\n"), "utf8").toString("base64url");
}

/**
 * The Gmail API (users.messages.send) with OAuth 2.0: a long-lived refresh token is traded for a short-lived
 * access token, which is cached until a minute before it expires. Needs GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET,
 * GMAIL_REFRESH_TOKEN (scope gmail.send) and EMAIL_FROM = the Gmail address the token belongs to.
 */
export function createGmailTransport(config: Config, fetchImpl: Fetch = fetch, now: () => number = Date.now): EmailTransport {
  let cached: { token: string; expiresAt: number } | null = null;

  async function accessToken(): Promise<string> {
    if (cached && now() < cached.expiresAt) return cached.token;
    const response = await fetchImpl("https://oauth2.googleapis.com/token", {
      method: "POST",
      signal: AbortSignal.timeout(EMAIL_TIMEOUT_MS),
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: config.gmail.clientId,
        client_secret: config.gmail.clientSecret,
        refresh_token: config.gmail.refreshToken,
        grant_type: "refresh_token",
      }).toString(),
    });
    if (!response.ok) throw new Error(`gmail_token_error_${response.status}`);
    const body = (await response.json()) as { access_token?: unknown; expires_in?: unknown };
    if (typeof body.access_token !== "string") throw new Error("gmail_token_error_no_token");
    const seconds = typeof body.expires_in === "number" ? body.expires_in : 3600;
    cached = { token: body.access_token, expiresAt: now() + Math.max(0, seconds - 60) * 1000 };
    return cached.token;
  }

  return async (email) => {
    const { clientId, clientSecret, refreshToken } = config.gmail;
    if (!clientId || !clientSecret || !refreshToken || !config.emailFrom) throw new Error("email_not_configured");
    const send = async (token: string) =>
      fetchImpl("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
        method: "POST",
        signal: AbortSignal.timeout(EMAIL_TIMEOUT_MS),
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ raw: buildGmailRaw(config.emailFrom, email) }),
      });
    let response = await send(await accessToken());
    if (response.status === 401) {
      // The cached access token was revoked or expired early: get a fresh one once and retry.
      cached = null;
      response = await send(await accessToken());
    }
    if (!response.ok) throw new Error(`email_provider_error_${response.status}`);
  };
}

/** The transport chosen by EMAIL_TRANSPORT. */
export function createEmailTransport(config: Config): EmailTransport {
  return config.emailTransport === "gmail" ? createGmailTransport(config) : createResendTransport(config);
}

export type SendLoginCode = (to: string, code: string) => Promise<void>;

/** Sends the sign-in code. */
export function createEmailSender(config: Config, transport: EmailTransport = createEmailTransport(config)): SendLoginCode {
  return (to, code) =>
    transport({
      to,
      subject: "Money Memory: קוד הכניסה שלך / Your sign-in code",
      text: `קוד הכניסה שלך ל-Money Memory: ${code}\nהקוד תקף ל-10 דקות.\n\nYour Money Memory sign-in code: ${code}\nThe code is valid for 10 minutes.`,
    });
}

export interface ContactMessage {
  /** The signed-in person's account email; replies go there. */
  replyTo: string;
  message: string;
}

export type SendContactMessage = (input: ContactMessage) => Promise<void>;

/** Sends a contact-form message to CONTACT_TO, with the person's account email as reply-to. */
export function createContactSender(
  config: Config,
  transport: EmailTransport = createEmailTransport(config),
): SendContactMessage {
  return async ({ replyTo, message }) => {
    if (!config.contactTo) throw new Error("email_not_configured");
    await transport({
      to: config.contactTo,
      replyTo,
      subject: "Money Memory: contact form",
      text: `${message}\n\n--\nSent from the Money Memory app contact form. Reply to this email to answer the user.`,
    });
  };
}
