import { describe, expect, it } from "vitest";
import { buildGmailRaw, createContactSender, createGmailTransport, createResendTransport } from "../src/email.js";
import { testConfig } from "./helpers.js";

type Call = { url: string; init: RequestInit };

/** A fake fetch that records calls and answers from a queue. */
function fakeFetch(answers: Array<{ status: number; body?: unknown }>) {
  const calls: Call[] = [];
  const impl = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    const next = answers.shift() ?? { status: 500 };
    return new Response(next.body === undefined ? null : JSON.stringify(next.body), { status: next.status });
  }) as typeof fetch;
  return { impl, calls };
}

const gmailConfig = {
  ...testConfig,
  emailTransport: "gmail" as const,
  emailFrom: "Money Memory <owner@gmail.com>",
  contactTo: "owner@gmail.com",
  gmail: { clientId: "client-id", clientSecret: "client-secret", refreshToken: "refresh-token" },
};

const decode = (raw: string) => Buffer.from(raw, "base64url").toString("utf8");

describe("Gmail message format", () => {
  it("builds headers, encodes a Hebrew subject and the body as UTF-8", () => {
    const raw = decode(
      buildGmailRaw("owner@gmail.com", { to: "a@example.com", replyTo: "b@example.com", subject: "קוד כניסה", text: "שלום 123456" }),
    );
    expect(raw).toContain("From: owner@gmail.com\r\n");
    expect(raw).toContain("To: a@example.com\r\n");
    expect(raw).toContain("Reply-To: b@example.com\r\n");
    expect(raw).toContain(`Subject: =?UTF-8?B?${Buffer.from("קוד כניסה").toString("base64")}?=`);
    const body = raw.split("\r\n\r\n")[1] ?? "";
    expect(Buffer.from(body.replace(/\r\n/g, ""), "base64").toString("utf8")).toBe("שלום 123456");
  });

  it("refuses a header value with a line break (header injection)", () => {
    expect(() => buildGmailRaw("owner@gmail.com", { to: "a@example.com\r\nBcc: x@evil.test", subject: "s", text: "t" })).toThrow(
      "invalid_header_value",
    );
  });
});

describe("Gmail transport", () => {
  it("trades the refresh token for an access token, sends, and reuses the token", async () => {
    const { impl, calls } = fakeFetch([
      { status: 200, body: { access_token: "access-1", expires_in: 3600 } },
      { status: 200, body: { id: "m1" } },
      { status: 200, body: { id: "m2" } },
    ]);
    const send = createGmailTransport(gmailConfig, impl);
    await send({ to: "a@example.com", subject: "s", text: "t" });
    await send({ to: "b@example.com", subject: "s", text: "t" });
    expect(calls.map((c) => c.url)).toEqual([
      "https://oauth2.googleapis.com/token",
      "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
      "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
    ]);
    expect(String(calls[0]?.init.body)).toContain("grant_type=refresh_token");
    expect(String(calls[0]?.init.body)).toContain("refresh_token=refresh-token");
    expect((calls[1]?.init.headers as Record<string, string>).Authorization).toBe("Bearer access-1");
  });

  it("gets a new access token after the old one expires", async () => {
    let clock = 0;
    const { impl, calls } = fakeFetch([
      { status: 200, body: { access_token: "access-1", expires_in: 3600 } },
      { status: 200 },
      { status: 200, body: { access_token: "access-2", expires_in: 3600 } },
      { status: 200 },
    ]);
    const send = createGmailTransport(gmailConfig, impl, () => clock);
    await send({ to: "a@example.com", subject: "s", text: "t" });
    clock = 3600 * 1000;
    await send({ to: "a@example.com", subject: "s", text: "t" });
    expect((calls[3]?.init.headers as Record<string, string>).Authorization).toBe("Bearer access-2");
  });

  it("retries once with a fresh token when Gmail answers 401", async () => {
    const { impl, calls } = fakeFetch([
      { status: 200, body: { access_token: "old", expires_in: 3600 } },
      { status: 401 },
      { status: 200, body: { access_token: "new", expires_in: 3600 } },
      { status: 200 },
    ]);
    await createGmailTransport(gmailConfig, impl)({ to: "a@example.com", subject: "s", text: "t" });
    expect(calls).toHaveLength(4);
  });

  it("fails clearly when the refresh token is no longer valid (for example a 7-day Testing token)", async () => {
    const { impl } = fakeFetch([{ status: 400, body: { error: "invalid_grant" } }]);
    await expect(createGmailTransport(gmailConfig, impl)({ to: "a@example.com", subject: "s", text: "t" })).rejects.toThrow(
      "gmail_token_error_400",
    );
  });

  it("refuses to send when the Gmail values are missing, without calling Google", async () => {
    const { impl, calls } = fakeFetch([]);
    const send = createGmailTransport({ ...gmailConfig, gmail: { clientId: "", clientSecret: "", refreshToken: "" } }, impl);
    await expect(send({ to: "a@example.com", subject: "s", text: "t" })).rejects.toThrow("email_not_configured");
    expect(calls).toHaveLength(0);
  });

  it("the contact sender sends to CONTACT_TO with the person as reply-to", async () => {
    const { impl, calls } = fakeFetch([{ status: 200, body: { access_token: "a", expires_in: 3600 } }, { status: 200 }]);
    await createContactSender(gmailConfig, createGmailTransport(gmailConfig, impl))({ replyTo: "user@example.com", message: "hello there" });
    const raw = decode(JSON.parse(String(calls[1]?.init.body)).raw as string);
    expect(raw).toContain("To: owner@gmail.com\r\n");
    expect(raw).toContain("Reply-To: user@example.com\r\n");
  });
});

describe("Resend transport", () => {
  it("still sends through Resend with reply_to", async () => {
    const { impl, calls } = fakeFetch([{ status: 200 }]);
    await createResendTransport({ ...testConfig, emailApiKey: "k", emailFrom: "x@example.com" }, impl)({
      to: "a@example.com",
      subject: "s",
      text: "t",
      replyTo: "b@example.com",
    });
    expect(calls[0]?.url).toBe("https://api.resend.com/emails");
    expect(JSON.parse(String(calls[0]?.init.body)).reply_to).toBe("b@example.com");
  });
});
