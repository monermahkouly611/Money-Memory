import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { DAY, makeApp, resetDb, signUp, testPrisma } from "./helpers";

beforeEach(resetDb);
afterAll(async () => {
  await testPrisma().$disconnect();
});

describe("GET /me", () => {
  it("returns only the signed-in user's data", async () => {
    const t = makeApp();
    const tokenA = await signUp(t, "a@example.com");
    const tokenB = await signUp(t, "b@example.com");
    const a = await request(t.app).get("/me").set("Authorization", `Bearer ${tokenA}`);
    const b = await request(t.app).get("/me").set("Authorization", `Bearer ${tokenB}`);
    expect(a.status).toBe(200);
    expect(a.body).toEqual({ email: "a@example.com", locale: "he" });
    expect(b.body).toEqual({ email: "b@example.com", locale: "he" });
  });

  it("returns 401 without a token or with a bad token", async () => {
    const t = makeApp();
    await signUp(t, "a@example.com");
    const none = await request(t.app).get("/me");
    expect(none.status).toBe(401);
    expect(none.body).toEqual({ error: "unauthorized" });
    const bad = await request(t.app).get("/me").set("Authorization", "Bearer not-a-real-token");
    expect(bad.status).toBe(401);
    expect(bad.body).toEqual({ error: "unauthorized" });
    const wrongScheme = await request(t.app).get("/me").set("Authorization", "Basic abc");
    expect(wrongScheme.status).toBe(401);
  });

  it("returns 401 after the session expires (31 days)", async () => {
    const t = makeApp();
    const token = await signUp(t, "a@example.com");
    t.advance(29 * DAY);
    expect((await request(t.app).get("/me").set("Authorization", `Bearer ${token}`)).status).toBe(200);
    t.advance(2 * DAY);
    const res = await request(t.app).get("/me").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "unauthorized" });
  });
});

describe("POST /auth/sign-out", () => {
  it("deletes only this session and returns 204", async () => {
    const t = makeApp();
    const tokenA = await signUp(t, "a@example.com");
    const tokenB = await signUp(t, "b@example.com");
    const out = await request(t.app).post("/auth/sign-out").set("Authorization", `Bearer ${tokenA}`);
    expect(out.status).toBe(204);
    expect((await request(t.app).get("/me").set("Authorization", `Bearer ${tokenA}`)).status).toBe(401);
    expect((await request(t.app).get("/me").set("Authorization", `Bearer ${tokenB}`)).status).toBe(200);
    expect(await t.prisma.session.count()).toBe(1);
  });

  it("requires authentication", async () => {
    const t = makeApp();
    const res = await request(t.app).post("/auth/sign-out");
    expect(res.status).toBe(401);
  });
});
