import request from "supertest";
import { describe, expect, it } from "vitest";
import { makeApp } from "./helpers";

describe("GET /health", () => {
  it("returns ok as plain text without authentication", async () => {
    const res = await request(makeApp().app).get("/health");
    expect(res.status).toBe(200);
    expect(res.text).toBe("ok");
    expect(res.headers["content-type"]).toMatch(/text\/plain/);
  });

  it("does not advertise the framework", async () => {
    const res = await request(makeApp().app).get("/health");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });
});
