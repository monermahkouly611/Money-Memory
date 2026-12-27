import { createHmac, randomBytes } from "node:crypto";
import { BlockList, isIP, isIPv6 } from "node:net";
import type { RequestHandler } from "express";
import { sendError } from "./http.js";

export const WINDOW_MS = 15 * 60 * 1000;
const MAX_KEYS = 10_000;
const SWEEP_MS = 60 * 1000;

/**
 * Addresses that are never limited. They belong to a proxy or a private network, never to a person on the
 * internet, so seeing one means TRUST_PROXY_HOPS is wrong and limiting it could lock everyone out.
 */
const notAPerson = new BlockList();
notAPerson.addSubnet("10.0.0.0", 8);
notAPerson.addSubnet("172.16.0.0", 12);
notAPerson.addSubnet("192.168.0.0", 16);
notAPerson.addSubnet("127.0.0.0", 8);
notAPerson.addSubnet("169.254.0.0", 16);
notAPerson.addSubnet("100.64.0.0", 10);
notAPerson.addAddress("::1", "ipv6");
notAPerson.addSubnet("fc00::", 7, "ipv6");
notAPerson.addSubnet("fe80::", 10, "ipv6");

/** The eight groups of a valid IPv6 address as numbers, whatever way it was written. */
function ipv6Groups(address: string): number[] {
  // The URL parser gives one spelling: lower case, no leading zeros, a dotted IPv4 tail turned into hex.
  const canonical = new URL(`http://[${address}]`).hostname.slice(1, -1);
  const [head = "", tail] = canonical.split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const zeros = tail === undefined ? [] : Array<string>(8 - left.length - right.length).fill("0");
  return [...left, ...zeros, ...right].map((group) => parseInt(group, 16));
}

/**
 * What one address is counted as, or null when it must not be limited. An IPv4 address written as IPv6 counts
 * as IPv4. IPv6 counts per /64, because one connection usually holds a whole /64.
 */
export function addressKey(raw: string): string | null {
  const address = raw.split("%")[0] ?? "";
  if (isIP(address) === 0) return null;
  if (!isIPv6(address)) return notAPerson.check(address) ? null : address;
  const groups = ipv6Groups(address);
  if (groups.slice(0, 5).every((group) => group === 0) && groups[5] === 0xffff) {
    const [high = 0, low = 0] = groups.slice(6);
    return addressKey(`${high >> 8}.${high & 255}.${low >> 8}.${low & 255}`);
  }
  if (notAPerson.check(address, "ipv6")) return null;
  return groups
    .slice(0, 4)
    .map((group) => group.toString(16))
    .join(":");
}

export interface RateLimiter {
  /** A handler that allows `max` requests per address in each window, counted separately for every `name`. */
  limit: (name: string, max: number) => RequestHandler;
  /** Number of counters held now. */
  size: () => number;
}

/**
 * Limits requests per network address. The counters live in memory only, under a keyed hash of the address with
 * a key made at start, so the address itself is never stored or logged. A restart clears them. This is enough for
 * one server; a second server needs a shared store.
 */
export function createRateLimiter({ enabled, maxKeys = MAX_KEYS }: { enabled: boolean; maxKeys?: number }): RateLimiter {
  const secret = randomBytes(32);
  // Every window has the same length and a key is added again only after it was removed, so the oldest come first.
  const counters = new Map<string, { count: number; resetAt: number }>();

  function sweep(now: number): void {
    for (const [key, counter] of counters) {
      if (counter.resetAt > now) break;
      counters.delete(key);
    }
  }
  // Also removes old counters when no requests arrive. It does not keep the process running.
  if (enabled) setInterval(() => sweep(Date.now()), SWEEP_MS).unref();

  return {
    size: () => counters.size,
    limit: (name, max) => (req, res, next) => {
      const address = enabled ? addressKey(req.ip ?? "") : null;
      if (address === null) {
        next();
        return;
      }
      const now = Date.now();
      sweep(now);
      const key = `${name}:${createHmac("sha256", secret).update(address).digest("base64url")}`;
      let counter = counters.get(key);
      if (!counter) {
        const oldest = counters.keys().next().value;
        if (counters.size >= maxKeys && oldest !== undefined) counters.delete(oldest);
        counter = { count: 0, resetAt: now + WINDOW_MS };
        counters.set(key, counter);
      }
      if (counter.count >= max) {
        res.setHeader("Retry-After", String(Math.ceil((counter.resetAt - now) / 1000)));
        sendError(res, 429, "too_many_requests");
        return;
      }
      counter.count += 1;
      next();
    },
  };
}
