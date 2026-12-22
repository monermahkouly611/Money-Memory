import type { Config } from "./config.js";

export type SendLoginCode = (to: string, code: string) => Promise<void>;

/** Sends the sign-in code through Resend's HTTP API (no extra package). Never logs the address or the code. */
export function createEmailSender(config: Config): SendLoginCode {
  return async (to, code) => {
    if (!config.emailApiKey || !config.emailFrom) {
      throw new Error("email_not_configured");
    }
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${config.emailApiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: config.emailFrom,
        to: [to],
        subject: "Money Memory: קוד הכניסה שלך / Your sign-in code",
        text: `קוד הכניסה שלך ל-Money Memory: ${code}\nהקוד תקף ל-10 דקות.\n\nYour Money Memory sign-in code: ${code}\nThe code is valid for 10 minutes.`,
      }),
    });
    if (!response.ok) throw new Error(`email_provider_error_${response.status}`);
  };
}

export interface ContactMessage {
  /** The signed-in person's account email; replies go there. */
  replyTo: string;
  message: string;
}

export type SendContactMessage = (input: ContactMessage) => Promise<void>;

/** Sends a contact-form message to CONTACT_TO through Resend's HTTP API. Never logs the address or the message. */
export function createContactSender(config: Config): SendContactMessage {
  return async ({ replyTo, message }) => {
    if (!config.emailApiKey || !config.emailFrom || !config.contactTo) {
      throw new Error("email_not_configured");
    }
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${config.emailApiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: config.emailFrom,
        to: [config.contactTo],
        reply_to: replyTo,
        subject: "Money Memory: contact form",
        text: `${message}\n\n--\nSent from the Money Memory app contact form. Reply to this email to answer the user.`,
      }),
    });
    if (!response.ok) throw new Error(`email_provider_error_${response.status}`);
  };
}
