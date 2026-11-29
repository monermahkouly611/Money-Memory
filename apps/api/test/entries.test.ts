import request from "supertest";
import { describe, expect, it } from "vitest";
import { setup, signUp } from "./helpers.js";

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
    await request(app).get("/obligations").expect(401);
    await request(app).post("/obligations").send(bill).expect(401);
  });

  it("creates, lists, updates and deletes", async () => {
    const { ctx, a } = await twoUsers();
    const created = await request(ctx.app).post("/obligations").set(a).send(bill).expect(201);
    expect(created.body.dueDate).toBe("2026-01-31");
    const list = await request(ctx.app).get("/obligations").set(a).expect(200);
    expect(list.body).toHaveLength(1);
    const upd = await request(ctx.app)
      .put(`/obligations/${created.body.id}`)
      .set(a)
      .send({ ...bill, name: "Rent 2" })
      .expect(200);
    expect(upd.body.name).toBe("Rent 2");
    await request(ctx.app).delete(`/obligations/${created.body.id}`).set(a).expect(204);
  });

  it("rejects bad bodies (zero amount, float, fake date)", async () => {
    const { ctx, a } = await twoUsers();
    for (const bad of [{ ...bill, amountAgorot: 0 }, { ...bill, amountAgorot: 10.5 }, { ...bill, dueDate: "2026-02-30" }]) {
      await request(ctx.app).post("/obligations").set(a).send(bad).expect(400);
    }
  });

  it("another user gets 404 when reading, changing, deleting or marking done", async () => {
    const { ctx, a, b } = await twoUsers();
    const created = await request(ctx.app).post("/obligations").set(a).send(bill).expect(201);
    const id = created.body.id as string;
    await request(ctx.app).put(`/obligations/${id}`).set(b).send(bill).expect(404);
    await request(ctx.app).delete(`/obligations/${id}`).set(b).expect(404);
    await request(ctx.app).post(`/obligations/${id}/done`).set(b).expect(404);
    expect((await request(ctx.app).get("/obligations").set(b).expect(200)).body).toHaveLength(0);
    expect((await request(ctx.app).get("/obligations").set(a).expect(200)).body).toHaveLength(1);
  });

  it("marking a monthly bill done creates the next one on the last day of short months", async () => {
    const { ctx, a } = await twoUsers();
    const first = await request(ctx.app).post("/obligations").set(a).send(bill).expect(201);
    const one = await request(ctx.app).post(`/obligations/${first.body.id}/done`).set(a).expect(200);
    expect(one.body.done.paidAt).not.toBeNull();
    expect(one.body.next.dueDate).toBe("2026-02-28");
    const two = await request(ctx.app).post(`/obligations/${one.body.next.id}/done`).set(a).expect(200);
    expect(two.body.next.dueDate).toBe("2026-03-31");
  });

  it("marking done twice does not create two next bills; one-time bills create none", async () => {
    const { ctx, a } = await twoUsers();
    const first = await request(ctx.app).post("/obligations").set(a).send(bill).expect(201);
    await request(ctx.app).post(`/obligations/${first.body.id}/done`).set(a).expect(200);
    const again = await request(ctx.app).post(`/obligations/${first.body.id}/done`).set(a).expect(200);
    expect(again.body.next).toBeNull();
    const once = await request(ctx.app).post("/obligations").set(a).send({ ...bill, repeat: "none" }).expect(201);
    const done = await request(ctx.app).post(`/obligations/${once.body.id}/done`).set(a).expect(200);
    expect(done.body.next).toBeNull();
  });
});

describe("transactions", () => {
  it("creates, lists, updates, deletes", async () => {
    const { ctx, a } = await twoUsers();
    const created = await request(ctx.app).post("/transactions").set(a).send(tx).expect(201);
    expect((await request(ctx.app).get("/transactions").set(a).expect(200)).body).toHaveLength(1);
    const upd = await request(ctx.app)
      .put(`/transactions/${created.body.id}`)
      .set(a)
      .send({ ...tx, amountAgorot: 2000 })
      .expect(200);
    expect(upd.body.amountAgorot).toBe(2000);
    await request(ctx.app).delete(`/transactions/${created.body.id}`).set(a).expect(204);
  });

  it("another user gets 404 when changing or deleting", async () => {
    const { ctx, a, b } = await twoUsers();
    const created = await request(ctx.app).post("/transactions").set(a).send(tx).expect(201);
    await request(ctx.app).put(`/transactions/${created.body.id}`).set(b).send(tx).expect(404);
    await request(ctx.app).delete(`/transactions/${created.body.id}`).set(b).expect(404);
    expect((await request(ctx.app).get("/transactions").set(b).expect(200)).body).toHaveLength(0);
  });
});
