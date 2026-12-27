import type { Request, Response } from "express";
import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadConfig } from "../src/config.js";
import { addressKey, createRateLimiter, WINDOW_MS } from "../src/rateLimit.js";
import { setup, signUp } from "./helpers.js";

const CALLER = "203.0.113.10";
const OTHER = "198.51.100.7";

type Ctx = ReturnType<typeof setup>;

/** A readable but invalid body: it counts towards the limit and touches nothing else. */
function ask(ctx: Ctx, forwardedFor?: string, path = "/v1/auth/request-code") {
  const call = request(ctx.app).post(path);
  if (forwardedFor) void call.set("X-Forwarded-For", forwardedFor);
  return call.send({});
}

async function statuses(ctx: Ctx, times: number, forwardedFor?: string, path?: string): Promise<number[]> {
  const all: number[] = [];
  for (let i = 0; i < times; i += 1) all.push((await ask(ctx, forwardedFor, path)).status);
  return all;
}

afterEach(() => vi.useRealTimers());

describe("limits per network address", () => {
  it.each([
    ["/v1/auth/request-code", 20],
    ["/v1/auth/verify", 40],
    ["/v1/auth/signup", 20],
  ])("blocks %s after %i requests and still serves another address", async (path, max) => {
    const ctx = setup({ trustProxyHops: 1 });
    expect(await statuses(ctx, max, CALLER, path)).toEqual(Array(max).fill(400));
    const blocked = await ask(ctx, CALLER, path);
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe("too_many_requests");
    expect(Number(blocked.headers["retry-after"])).toBeGreaterThan(0);
    expect((await ask(ctx, OTHER, path)).status).toBe(400);
  });

  it("counts every route separately", async () => {
    const ctx = setup({ trustProxyHops: 1 });
    await statuses(ctx, 21, CALLER);
    expect((await ask(ctx, CALLER, "/v1/auth/signup")).status).toBe(400);
  });

  it("limits the contact form for a signed-in person", async () => {
    const ctx = setup({ trustProxyHops: 1 });
    const token = await signUp(ctx, "a@example.com");
    const write = () =>
      request(ctx.app).post("/v1/contact").set("X-Forwarded-For", CALLER).set("Authorization", `Bearer ${token}`).send({});
    for (let i = 0; i < 20; i += 1) expect((await write()).status).toBe(400);
    expect((await write()).status).toBe(429);
  });

  it("opens again after the window", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const ctx = setup({ trustProxyHops: 1 });
    await statuses(ctx, 20, CALLER);
    vi.setSystemTime(Date.now() + WINDOW_MS - 1000);
    expect((await ask(ctx, CALLER)).status).toBe(429);
    vi.setSystemTime(Date.now() + 2000);
    expect((await ask(ctx, CALLER)).status).toBe(400);
  });

  it("never limits a private address, which can only be a proxy", async () => {
    const ctx = setup({ trustProxyHops: 1 });
    // Without the header the caller is 127.0.0.1.
    expect(await statuses(ctx, 25)).not.toContain(429);
    expect(await statuses(ctx, 25, "10.1.2.3")).not.toContain(429);
  });

  it.each([null, 0])("does not limit a public address when the setting is %s", async (trustProxyHops) => {
    const ctx = setup({ trustProxyHops });
    expect(await statuses(ctx, 25, CALLER)).not.toContain(429);
  });

  it("is not helped by a made-up first address", async () => {
    const ctx = setup({ trustProxyHops: 1 });
    for (let i = 0; i < 20; i += 1) await ask(ctx, `192.0.2.${i}, ${CALLER}`);
    expect((await ask(ctx, `192.0.2.99, ${CALLER}`)).status).toBe(429);
  });

  it("counts one IPv6 /64 together", async () => {
    const ctx = setup({ trustProxyHops: 1 });
    for (let i = 1; i <= 20; i += 1) await ask(ctx, `2001:db8:1:2::${i}`);
    expect((await ask(ctx, "2001:0DB8:0001:0002:ffff:ffff:ffff:ffff")).status).toBe(429);
    expect((await ask(ctx, "2001:db8:1:3::1")).status).toBe(400);
  });

  it("puts no address in the log", async () => {
    const lines: string[] = [];
    const spies = [vi.spyOn(console, "log"), vi.spyOn(console, "error")];
    const ctx = setup({ trustProxyHops: 1 }, { log: (line) => lines.push(line) });
    await statuses(ctx, 21, CALLER);
    const all = [...lines, ...spies.flatMap((spy) => spy.mock.calls.flat().map(String))].join("\n");
    spies.forEach((spy) => spy.mockRestore());
    expect(all).toContain("POST /v1/auth/request-code 429");
    expect(all).not.toContain(CALLER);
  });
});

describe("address keys", () => {
  it("gives two spellings of one /64 the same key", () => {
    expect(addressKey("2001:db8:0:0:1::1")).toBe(addressKey("2001:0DB8::2"));
    expect(addressKey("2001:db8::1")).not.toBe(addressKey("2001:db8:0:1::1"));
  });

  it("counts an IPv4 address written as IPv6 as IPv4", () => {
    expect(addressKey(`::ffff:${CALLER}`)).toBe(CALLER);
    expect(addressKey("::ffff:cb00:710a")).toBe(CALLER);
    expect(addressKey("0:0:0:0:0:FFFF:CB00:710A")).toBe(CALLER);
    expect(addressKey("::ffff:10.0.0.1")).toBeNull();
    expect(addressKey("::ffff:a00:1")).toBeNull();
  });

  it.each(["127.0.0.1", "172.16.0.1", "192.168.1.1", "169.254.1.1", "100.64.0.1", "::1", "fd00::1", "fe80::1%eth0", "", "unknown"])(
    "never limits %s",
    (address) => {
      expect(addressKey(address)).toBeNull();
    },
  );
});

describe("memory", () => {
  it("keeps at most the allowed number of counters and drops the oldest", () => {
    const limiter = createRateLimiter({ enabled: true, maxKeys: 2 });
    const handler = limiter.limit("x", 1);
    const hit = (ip: string) => {
      let allowed = false;
      const res = { setHeader: () => undefined, status: () => ({ json: () => undefined }) };
      handler({ ip } as Request, res as unknown as Response, () => {
        allowed = true;
      });
      return allowed;
    };
    expect([hit("203.0.113.1"), hit("203.0.113.2"), hit("203.0.113.2")]).toEqual([true, true, false]);
    expect(hit("203.0.113.3")).toBe(true);
    expect(limiter.size()).toBe(2);
    // The first address was dropped, so it starts again.
    expect(hit("203.0.113.1")).toBe(true);
  });
});

describe("TRUST_PROXY_HOPS", () => {
  const base = { DATABASE_URL: "x", SESSION_SECRET: "x".repeat(20) };

  it.each([
    [undefined, null],
    ["", null],
    ["0", 0],
    ["5", 5],
  ])("reads %j as %j", (value, hops) => {
    expect(loadConfig({ ...base, TRUST_PROXY_HOPS: value }).trustProxyHops).toBe(hops);
  });

  it.each(["6", "abc", "-1", "1.5", "true"])("stops the start on %s", (value) => {
    expect(() => loadConfig({ ...base, TRUST_PROXY_HOPS: value })).toThrow(/TRUST_PROXY_HOPS/);
  });
});
