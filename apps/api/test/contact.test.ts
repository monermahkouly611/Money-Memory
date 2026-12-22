import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { MAX_CONTACT_PER_HOUR } from "../src/routes/contact.js";
import { setup, signUp, testConfig } from "./helpers.js";

const MESSAGE = "Hello, the reminders screen is great but I found a typo.";

describe("contact form", () => {
  it("needs a signed-in user", async () => {
    const ctx = setup();
    await request(ctx.app).post("/v1/contact").send({ message: MESSAGE }).expect(401);
    expect(ctx.contacts).toHaveLength(0);
  });

  it("sends the message to the owner with the account email as reply-to", async () => {
    const ctx = setup();
    const token = await signUp(ctx, "a@example.com");
    await request(ctx.app).post("/v1/contact").set("Authorization", `Bearer ${token}`).send({ message: `  ${MESSAGE}  ` }).expect(204);
    expect(ctx.contacts).toEqual([{ replyTo: "a@example.com", message: MESSAGE }]);
  });

  it("the reply-to is always the signed-in user's own email, never one sent in the body", async () => {
    const ctx = setup();
    await signUp(ctx, "a@example.com");
    const tokenB = await signUp(ctx, "b@example.com");
    await request(ctx.app)
      .post("/v1/contact")
      .set("Authorization", `Bearer ${tokenB}`)
      .send({ message: MESSAGE, replyTo: "a@example.com", email: "a@example.com" })
      .expect(204);
    expect(ctx.contacts[0]?.replyTo).toBe("b@example.com");
  });

  it("rejects a message that is too short or too long", async () => {
    const ctx = setup();
    const token = await signUp(ctx, "a@example.com");
    const auth = { Authorization: `Bearer ${token}` };
    await request(ctx.app).post("/v1/contact").set(auth).send({ message: "hi" }).expect(400);
    await request(ctx.app).post("/v1/contact").set(auth).send({ message: "x".repeat(2001) }).expect(400);
    await request(ctx.app).post("/v1/contact").set(auth).send({}).expect(400);
    expect(ctx.contacts).toHaveLength(0);
  });

  it("limits each user to a few messages an hour, separately per user", async () => {
    const ctx = setup();
    const tokenA = await signUp(ctx, "a@example.com");
    const tokenB = await signUp(ctx, "b@example.com");
    for (let i = 0; i < MAX_CONTACT_PER_HOUR; i += 1) {
      await request(ctx.app).post("/v1/contact").set("Authorization", `Bearer ${tokenA}`).send({ message: MESSAGE }).expect(204);
    }
    await request(ctx.app).post("/v1/contact").set("Authorization", `Bearer ${tokenA}`).send({ message: MESSAGE }).expect(429);
    await request(ctx.app).post("/v1/contact").set("Authorization", `Bearer ${tokenB}`).send({ message: MESSAGE }).expect(204);
  });

  it("answers 503 when no inbox is set, and sends nothing", async () => {
    const ctx = setup({ contactTo: "" });
    const token = await signUp(ctx, "a@example.com");
    const res = await request(ctx.app).post("/v1/contact").set("Authorization", `Bearer ${token}`).send({ message: MESSAGE }).expect(503);
    expect(res.body.error.code).toBe("contact_unavailable");
    expect(ctx.contacts).toHaveLength(0);
  });

  it("answers 502 when the email provider fails, and a failed send does not use up the limit", async () => {
    const ctx = setup();
    const token = await signUp(ctx, "a@example.com");
    let fail = true;
    const app = createApp({
      db: ctx.db,
      config: testConfig,
      log: () => undefined,
      sendLoginCode: async () => undefined,
      sendContactMessage: async () => {
        if (fail) throw new Error("provider down");
      },
    });
    const auth = { Authorization: `Bearer ${token}` };
    for (let i = 0; i < MAX_CONTACT_PER_HOUR + 1; i += 1) {
      await request(app).post("/v1/contact").set(auth).send({ message: MESSAGE }).expect(502);
    }
    fail = false;
    await request(app).post("/v1/contact").set(auth).send({ message: MESSAGE }).expect(204);
  });

  it("never logs the message or the email", async () => {
    const lines: string[] = [];
    const ctx = setup();
    const token = await signUp(ctx, "a@example.com");
    const app = createApp({
      db: ctx.db,
      config: testConfig,
      log: (line) => lines.push(line),
      sendLoginCode: async () => undefined,
      sendContactMessage: async () => undefined,
    });
    await request(app).post("/v1/contact").set("Authorization", `Bearer ${token}`).send({ message: MESSAGE }).expect(204);
    expect(lines.join("\n")).not.toContain("a@example.com");
    expect(lines.join("\n")).not.toContain("typo");
    expect(lines).toContain(lines.find((l) => l.startsWith("POST /v1/contact 204")));
  });
});
