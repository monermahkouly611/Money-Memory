import request from "supertest";
import { describe, expect, it } from "vitest";
import { setup, signUp, testConfig } from "./helpers.js";

const bill = { kind: "bill", name: "Rent", amountAgorot: 350000, dueDate: "2026-01-31", repeat: "monthly" };
const tx = { type: "expense", name: "Milk", amountAgorot: 1290, date: "2026-11-02", category: "groceries" };

async function twoUsers() {
  const ctx = setup();
  const a = await signUp(ctx, "a@example.com");
  const b = await signUp(ctx, "b@example.com");
  const as = (t: string) => ({ Authorization: `Bearer ${t}` });
  return { ctx, a: as(a), b: as(b) };
}

describe("obligations", () => {
  it("needs sign-in", async () => {
    const { app } = setup();
    await request(app).get("/v1/obligations").expect(401);
    await request(app).post("/v1/obligations").send(bill).expect(401);
  });

  it("creates, lists, updates and deletes", async () => {
    const { ctx, a } = await twoUsers();
    const created = await request(ctx.app).post("/v1/obligations").set(a).send(bill).expect(201);
    expect(created.body.dueDate).toBe("2026-01-31");
    const list = await request(ctx.app).get("/v1/obligations").set(a).expect(200);
    expect(list.body.items).toHaveLength(1);
    expect(list.body).toMatchObject({ page: 1, limit: 50, total: 1 });
    const upd = await request(ctx.app)
      .put(`/v1/obligations/${created.body.id}`)
      .set(a)
      .send({ ...bill, name: "Rent 2" })
      .expect(200);
    expect(upd.body.name).toBe("Rent 2");
    await request(ctx.app).delete(`/v1/obligations/${created.body.id}`).set(a).expect(204);
  });

  it("rejects bad bodies (zero amount, float, fake date)", async () => {
    const { ctx, a } = await twoUsers();
    for (const bad of [{ ...bill, amountAgorot: 0 }, { ...bill, amountAgorot: 10.5 }, { ...bill, dueDate: "2026-02-30" }]) {
      await request(ctx.app).post("/v1/obligations").set(a).send(bad).expect(400);
    }
  });

  it("another user gets 404 when reading, changing, deleting or marking done", async () => {
    const { ctx, a, b } = await twoUsers();
    const created = await request(ctx.app).post("/v1/obligations").set(a).send(bill).expect(201);
    const id = created.body.id as string;
    await request(ctx.app).put(`/v1/obligations/${id}`).set(b).send(bill).expect(404);
    await request(ctx.app).delete(`/v1/obligations/${id}`).set(b).expect(404);
    await request(ctx.app).post(`/v1/obligations/${id}/done`).set(b).expect(404);
    expect((await request(ctx.app).get("/v1/obligations").set(b).expect(200)).body.items).toHaveLength(0);
    expect((await request(ctx.app).get("/v1/obligations").set(a).expect(200)).body.items).toHaveLength(1);
  });

  it("marking a monthly bill done creates the next one on the last day of short months", async () => {
    const { ctx, a } = await twoUsers();
    const first = await request(ctx.app).post("/v1/obligations").set(a).send(bill).expect(201);
    const one = await request(ctx.app).post(`/v1/obligations/${first.body.id}/done`).set(a).expect(200);
    expect(one.body.done.paidAt).not.toBeNull();
    expect(one.body.next.dueDate).toBe("2026-02-28");
    const two = await request(ctx.app).post(`/v1/obligations/${one.body.next.id}/done`).set(a).expect(200);
    expect(two.body.next.dueDate).toBe("2026-03-31");
  });

  it("marking done twice does not create two next bills; one-time bills create none", async () => {
    const { ctx, a } = await twoUsers();
    const first = await request(ctx.app).post("/v1/obligations").set(a).send(bill).expect(201);
    await request(ctx.app).post(`/v1/obligations/${first.body.id}/done`).set(a).expect(200);
    const again = await request(ctx.app).post(`/v1/obligations/${first.body.id}/done`).set(a).expect(200);
    expect(again.body.next).toBeNull();
    const once = await request(ctx.app).post("/v1/obligations").set(a).send({ ...bill, repeat: "none" }).expect(201);
    const done = await request(ctx.app).post(`/v1/obligations/${once.body.id}/done`).set(a).expect(200);
    expect(done.body.next).toBeNull();
  });
});

describe("v1 conventions", () => {
  it("answers errors as { error: { code, message } }", async () => {
    const { ctx, a } = await twoUsers();
    const res = await request(ctx.app).get("/v1/obligations").expect(401);
    expect(res.body).toEqual({ error: { code: "unauthorized", message: expect.any(String) } });
    // Not signed in, every /v1 path answers 401 first; signed in, an unknown path is a 404.
    const missing = await request(ctx.app).get("/v1/nothing-here").set(a).expect(404);
    expect(missing.body.error.code).toBe("not_found");
  });

  it("rejects the old unversioned paths", async () => {
    const { app } = setup();
    await request(app).get("/obligations").expect(404);
  });

  it("rejects broken JSON with 400 and a too-large body with 413", async () => {
    const { app } = setup();
    await request(app).post("/v1/auth/request-code").set("Content-Type", "application/json").send("{oops").expect(400);
    const big = JSON.stringify({ email: "a@example.com", pad: "x".repeat(110_000) });
    await request(app).post("/v1/auth/request-code").set("Content-Type", "application/json").send(big).expect(413);
  });

  it("pages lists and refuses bad page values", async () => {
    const { ctx, a } = await twoUsers();
    for (let i = 0; i < 3; i += 1) {
      await request(ctx.app).post("/v1/transactions").set(a).send({ ...tx, name: `Item ${i}` }).expect(201);
    }
    const first = await request(ctx.app).get("/v1/transactions?page=1&limit=2").set(a).expect(200);
    expect(first.body.items).toHaveLength(2);
    expect(first.body).toMatchObject({ page: 1, limit: 2, total: 3 });
    const second = await request(ctx.app).get("/v1/transactions?page=2&limit=2").set(a).expect(200);
    expect(second.body.items).toHaveLength(1);
    await request(ctx.app).get("/v1/transactions?limit=101").set(a).expect(400);
    await request(ctx.app).get("/v1/transactions?page=0").set(a).expect(400);
  });

  it("logs the route pattern only", async () => {
    const lines: string[] = [];
    const ctx = setup();
    const { createApp } = await import("../src/app.js");
    const app = createApp({ db: ctx.db, config: testConfig, sendLoginCode: async () => undefined, log: (l) => lines.push(l) });
    await request(app).post("/v1/auth/request-code").send({ email: "secret.person@example.com" });
    expect(lines.join("\n")).toContain("POST /v1/auth/request-code");
    expect(lines.join("\n")).not.toContain("secret.person");
  });
});

describe("transactions", () => {
  it("creates, lists, updates, deletes", async () => {
    const { ctx, a } = await twoUsers();
    const created = await request(ctx.app).post("/v1/transactions").set(a).send(tx).expect(201);
    expect((await request(ctx.app).get("/v1/transactions").set(a).expect(200)).body.items).toHaveLength(1);
    const upd = await request(ctx.app)
      .put(`/v1/transactions/${created.body.id}`)
      .set(a)
      .send({ ...tx, amountAgorot: 2000 })
      .expect(200);
    expect(upd.body.amountAgorot).toBe(2000);
    await request(ctx.app).delete(`/v1/transactions/${created.body.id}`).set(a).expect(204);
  });

  it("another user gets 404 when changing or deleting", async () => {
    const { ctx, a, b } = await twoUsers();
    const created = await request(ctx.app).post("/v1/transactions").set(a).send(tx).expect(201);
    await request(ctx.app).put(`/v1/transactions/${created.body.id}`).set(b).send(tx).expect(404);
    await request(ctx.app).delete(`/v1/transactions/${created.body.id}`).set(b).expect(404);
    expect((await request(ctx.app).get("/v1/transactions").set(b).expect(200)).body.items).toHaveLength(0);
  });
});
