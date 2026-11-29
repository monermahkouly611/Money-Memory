import request from "supertest";
import { describe, expect, it } from "vitest";
import { setup } from "./helpers.js";

describe("GET /health", () => {
  it("returns ok", async () => {
    const res = await request(setup().app).get("/health");
    expect(res.status).toBe(200);
    expect(res.text).toBe("ok");
  });
});
