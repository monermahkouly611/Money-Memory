import request from "supertest";
import { describe, expect, it } from "vitest";
import { setup, signUp } from "./helpers.js";

async function twoUsers(delayMs = 0) {
  const ctx = setup({}, { delayMs });
  const a = await signUp(ctx, "a@example.com");
  const b = await signUp(ctx, "b@example.com");
  const as = (t: string) => ({ Authorization: `Bearer ${t}` });
  return { ctx, a: as(a), b: as(b) };
}

describe("budgets", () => {
  it("needs sign-in", async () => {
    const { app } = setup();
    await request(app).get("/v1/budgets").expect(401);
    await request(app).put("/v1/budgets/groceries").send({ limitAgorot: 1000 }).expect(401);
  });

  it("sets, changes, lists and removes a category limit", async () => {
    const { ctx, a } = await twoUsers();
    const first = await request(ctx.app).put("/v1/budgets/groceries").set(a).send({ limitAgorot: 150000 }).expect(200);
    expect(first.body).toMatchObject({ category: "groceries", limitAgorot: 150000 });
    const again = await request(ctx.app).put("/v1/budgets/groceries").set(a).send({ limitAgorot: 160000 }).expect(200);
    expect(again.body.id).toBe(first.body.id);
    const list = await request(ctx.app).get("/v1/budgets").set(a).expect(200);
    expect(list.body.items).toHaveLength(1);
    expect(list.body.items[0].limitAgorot).toBe(160000);
    await request(ctx.app).delete("/v1/budgets/groceries").set(a).expect(204);
    await request(ctx.app).delete("/v1/budgets/groceries").set(a).expect(404);
  });

  it("rejects bad input", async () => {
    const { ctx, a } = await twoUsers();
    await request(ctx.app).put("/v1/budgets/groceries").set(a).send({ limitAgorot: 0 }).expect(400);
    await request(ctx.app).put("/v1/budgets/groceries").set(a).send({ limitAgorot: 10.5 }).expect(400);
    await request(ctx.app).put("/v1/budgets/not-a-category").set(a).send({ limitAgorot: 1000 }).expect(404);
  });

  it("another user cannot see or change my limits (404, nothing leaks)", async () => {
    const { ctx, a, b } = await twoUsers();
    await request(ctx.app).put("/v1/budgets/transport").set(a).send({ limitAgorot: 50000 }).expect(200);
    await request(ctx.app).delete("/v1/budgets/transport").set(b).expect(404);
    expect((await request(ctx.app).get("/v1/budgets").set(b).expect(200)).body.items).toHaveLength(0);
    // User B setting the same category creates their own row and leaves A's untouched.
    await request(ctx.app).put("/v1/budgets/transport").set(b).send({ limitAgorot: 1 }).expect(200);
    expect((await request(ctx.app).get("/v1/budgets").set(a).expect(200)).body.items[0].limitAgorot).toBe(50000);
  });
});

describe("savings goals", () => {
  const goal = { name: "Emergency fund", targetAgorot: 1000000, targetDate: "2027-08-20" };

  it("needs sign-in", async () => {
    const { app } = setup();
    await request(app).get("/v1/goals").expect(401);
    await request(app).post("/v1/goals").send(goal).expect(401);
  });

  it("creates, lists, updates and deletes", async () => {
    const { ctx, a } = await twoUsers();
    const created = await request(ctx.app).post("/v1/goals").set(a).send(goal).expect(201);
    expect(created.body).toMatchObject({ name: "Emergency fund", savedAgorot: 0, targetDate: "2027-08-20" });
    const list = await request(ctx.app).get("/v1/goals").set(a).expect(200);
    expect(list.body.items).toHaveLength(1);
    const upd = await request(ctx.app)
      .put(`/v1/goals/${created.body.id}`)
      .set(a)
      .send({ name: "Safety net", targetAgorot: 2000000 })
      .expect(200);
    expect(upd.body).toMatchObject({ name: "Safety net", targetAgorot: 2000000, targetDate: null });
    await request(ctx.app).delete(`/v1/goals/${created.body.id}`).set(a).expect(204);
  });

  it("moves money in and out, never below zero", async () => {
    const { ctx, a } = await twoUsers();
    const created = await request(ctx.app).post("/v1/goals").set(a).send(goal).expect(201);
    const url = `/v1/goals/${created.body.id}/deposit`;
    expect((await request(ctx.app).post(url).set(a).send({ amountAgorot: 10000 }).expect(200)).body.savedAgorot).toBe(10000);
    expect((await request(ctx.app).post(url).set(a).send({ amountAgorot: 50000 }).expect(200)).body.savedAgorot).toBe(60000);
    expect((await request(ctx.app).post(url).set(a).send({ amountAgorot: -20000 }).expect(200)).body.savedAgorot).toBe(40000);
    await request(ctx.app).post(url).set(a).send({ amountAgorot: -40001 }).expect(400);
    await request(ctx.app).post(url).set(a).send({ amountAgorot: 0 }).expect(400);
    await request(ctx.app).post(url).set(a).send({ amountAgorot: 1.5 }).expect(400);
  });

  it("keeps every deposit when several arrive at the same moment", async () => {
    const { ctx, a } = await twoUsers(15);
    const created = await request(ctx.app).post("/v1/goals").set(a).send(goal).expect(201);
    const url = `/v1/goals/${created.body.id}/deposit`;
    await Promise.all(Array.from({ length: 20 }, () => request(ctx.app).post(url).set(a).send({ amountAgorot: 100 }).expect(200)));
    expect((await request(ctx.app).get("/v1/goals").set(a).expect(200)).body.items[0].savedAgorot).toBe(2000);
  });

  it("rejects bad input", async () => {
    const { ctx, a } = await twoUsers();
    await request(ctx.app).post("/v1/goals").set(a).send({ ...goal, targetAgorot: 0 }).expect(400);
    await request(ctx.app).post("/v1/goals").set(a).send({ ...goal, name: "" }).expect(400);
    await request(ctx.app).post("/v1/goals").set(a).send({ ...goal, targetDate: "2027-02-30" }).expect(400);
  });

  it("another user gets 404 when reading, changing, deleting or moving money", async () => {
    const { ctx, a, b } = await twoUsers();
    const created = await request(ctx.app).post("/v1/goals").set(a).send(goal).expect(201);
    const id = created.body.id as string;
    await request(ctx.app).put(`/v1/goals/${id}`).set(b).send(goal).expect(404);
    await request(ctx.app).delete(`/v1/goals/${id}`).set(b).expect(404);
    await request(ctx.app).post(`/v1/goals/${id}/deposit`).set(b).send({ amountAgorot: 100 }).expect(404);
    expect((await request(ctx.app).get("/v1/goals").set(b).expect(200)).body.items).toHaveLength(0);
    expect((await request(ctx.app).get("/v1/goals").set(a).expect(200)).body.items[0].savedAgorot).toBe(0);
  });
});
