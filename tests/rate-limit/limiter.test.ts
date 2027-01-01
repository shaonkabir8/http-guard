import { describe, expect, it } from "vitest";
import { createRateLimitMiddleware, resolveRateLimitSettings } from "../../src/modules/rate-limit/limiter.js";
import { ConfigurationError, InvalidClientKeyError } from "../../src/core/errors.js";
import { createRequest, createResponse, manualClock, run } from "../helpers/mock.js";

const req = (ip = "203.0.113.5") => createRequest({ ip });

describe("rateLimit: thresholds", () => {
  it("allows requests below and at the limit", () => {
    const clock = manualClock();
    const mw = createRateLimitMiddleware({ limit: 3, windowMs: 1000 }, clock.now);
    for (let i = 1; i <= 3; i += 1) {
      const res = createResponse();
      const out = run(mw, req(), res);
      expect(out.nextCalls).toBe(1);
      expect(res.statusCode).toBe(200);
      expect(res.read("RateLimit-Remaining")).toBe(String(3 - i));
    }
  });

  it("rejects requests above the limit with 429 and does not call next", () => {
    const clock = manualClock();
    const mw = createRateLimitMiddleware({ limit: 2, windowMs: 1000 }, clock.now);
    run(mw, req(), createResponse());
    run(mw, req(), createResponse());
    const res = createResponse();
    const out = run(mw, req(), res);
    expect(out.nextCalls).toBe(0);
    expect(res.statusCode).toBe(429);
    expect(res.ended).toBe(true);
    expect(res.body).toBe("Too many requests, please try again later.");
    expect(res.read("Retry-After")).toBe("1");
  });

  it("allows traffic again after the window expires", () => {
    const clock = manualClock();
    const mw = createRateLimitMiddleware({ limit: 1, windowMs: 1000 }, clock.now);
    run(mw, req(), createResponse());
    expect(run(mw, req(), createResponse()).nextCalls).toBe(0);
    clock.advance(1000);
    expect(run(mw, req(), createResponse()).nextCalls).toBe(1);
  });

  it("tracks each client independently", () => {
    const mw = createRateLimitMiddleware({ limit: 1, windowMs: 1000 }, manualClock().now);
    expect(run(mw, req("198.51.100.1"), createResponse()).nextCalls).toBe(1);
    expect(run(mw, req("198.51.100.2"), createResponse()).nextCalls).toBe(1);
    expect(run(mw, req("198.51.100.1"), createResponse()).nextCalls).toBe(0);
  });

  it("reports the remaining time as RateLimit-Reset in seconds", () => {
    const clock = manualClock();
    const mw = createRateLimitMiddleware({ limit: 5, windowMs: 10_000 }, clock.now);
    run(mw, req(), createResponse()); // window starts here, at t=0
    clock.advance(2500);
    const res = createResponse();
    run(mw, req(), res);
    expect(res.read("RateLimit-Reset")).toBe("8");
  });

  it("uses the window-start when computing Retry-After on rejection", () => {
    const clock = manualClock();
    const mw = createRateLimitMiddleware({ limit: 1, windowMs: 5000 }, clock.now);
    run(mw, req(), createResponse());
    clock.advance(1200);
    const res = createResponse();
    run(mw, req(), res);
    expect(res.read("Retry-After")).toBe("4");
  });
});

describe("rateLimit: headers", () => {
  it("emits standard headers by default and omits legacy headers", () => {
    const res = createResponse();
    run(createRateLimitMiddleware({ limit: 10 }, manualClock().now), req(), res);
    expect(res.read("RateLimit-Limit")).toBe("10");
    expect(res.read("X-RateLimit-Limit")).toBeUndefined();
  });

  it("emits legacy X-RateLimit headers when enabled", () => {
    const res = createResponse();
    run(createRateLimitMiddleware({ limit: 10, legacyHeaders: true }, manualClock().now), req(), res);
    expect(res.read("X-RateLimit-Limit")).toBe("10");
    expect(res.read("X-RateLimit-Remaining")).toBe("9");
    expect(Number(res.read("X-RateLimit-Reset"))).toBeGreaterThan(0);
  });

  it("omits standard headers when disabled", () => {
    const res = createResponse();
    run(createRateLimitMiddleware({ standardHeaders: false }, manualClock().now), req(), res);
    expect(res.read("RateLimit-Limit")).toBeUndefined();
  });

  it("honours a custom message and status code", () => {
    const clock = manualClock();
    const mw = createRateLimitMiddleware({ limit: 1, message: "slow down", statusCode: 503 }, clock.now);
    run(mw, req(), createResponse());
    const res = createResponse();
    run(mw, req(), res);
    expect(res.statusCode).toBe(503);
    expect(res.body).toBe("slow down");
    expect(res.read("Content-Length")).toBe("9");
  });
});

describe("rateLimit: keys and skip", () => {
  it("uses the custom keyGenerator", () => {
    const mw = createRateLimitMiddleware(
      { limit: 1, keyGenerator: (r) => String(r.headers["x-api-key"]) },
      manualClock().now,
    );
    const a = createRequest({ headers: { "x-api-key": "A" }, ip: "1.1.1.1" });
    const b = createRequest({ headers: { "x-api-key": "B" }, ip: "1.1.1.1" });
    expect(run(mw, a, createResponse()).nextCalls).toBe(1);
    expect(run(mw, b, createResponse()).nextCalls).toBe(1);
    expect(run(mw, a, createResponse()).nextCalls).toBe(0);
  });

  it("skip bypasses counting entirely", () => {
    const mw = createRateLimitMiddleware({ limit: 1, skip: () => true }, manualClock().now);
    for (let i = 0; i < 5; i += 1) {
      const res = createResponse();
      expect(run(mw, req(), res).nextCalls).toBe(1);
      expect(res.read("RateLimit-Limit")).toBeUndefined();
    }
  });

  it("skip returning false counts the request", () => {
    const mw = createRateLimitMiddleware({ limit: 1, skip: () => false }, manualClock().now);
    run(mw, req(), createResponse());
    expect(run(mw, req(), createResponse()).nextCalls).toBe(0);
  });

  it.each([
    ["empty string", () => ""],
    ["non-string", () => 42],
    ["undefined", () => undefined],
    ["control characters", () => "a\nb"],
    ["oversized", () => "x".repeat(513)],
  ])("forwards an InvalidClientKeyError for an invalid key (%s)", (_label, generator) => {
    const mw = createRateLimitMiddleware({ keyGenerator: generator as never }, manualClock().now);
    const out = run(mw, req(), createResponse());
    expect(out.nextCalls).toBe(1);
    expect(out.error).toBeInstanceOf(InvalidClientKeyError);
  });

  it("forwards errors thrown by keyGenerator", () => {
    const mw = createRateLimitMiddleware(
      {
        keyGenerator: () => {
          throw new Error("db down");
        },
      },
      manualClock().now,
    );
    const out = run(mw, req(), createResponse());
    expect((out.error as Error).message).toBe("db down");
  });

  it("forwards errors thrown by skip", () => {
    const mw = createRateLimitMiddleware(
      {
        skip: () => {
          throw new Error("skip failed");
        },
      },
      manualClock().now,
    );
    expect((run(mw, req(), createResponse()).error as Error).message).toBe("skip failed");
  });

  it("falls back to a shared 'unknown' key when no client address is available", () => {
    const mw = createRateLimitMiddleware({ limit: 1 }, manualClock().now);
    const noAddress = createRequest();
    expect(run(mw, noAddress, createResponse()).nextCalls).toBe(1);
    expect(run(mw, createRequest(), createResponse()).nextCalls).toBe(0);
  });

  it("does not trust X-Forwarded-For when req.ip is the socket address", () => {
    const mw = createRateLimitMiddleware({ limit: 1 }, manualClock().now);
    const spoofed = (ip: string) =>
      createRequest({ ip, headers: { "x-forwarded-for": "9.9.9.9" } });
    expect(run(mw, spoofed("10.0.0.1"), createResponse()).nextCalls).toBe(1);
    // Rotating the spoofed header must not reset the bucket for the same socket address.
    expect(run(mw, spoofed("10.0.0.1"), createResponse()).nextCalls).toBe(0);
  });
});

describe("rateLimit: invalid configuration", () => {
  it.each([
    ["zero windowMs", { windowMs: 0 }],
    ["fractional windowMs", { windowMs: 1.5 }],
    ["windowMs beyond timer range", { windowMs: 2_147_483_648 }],
    ["zero limit", { limit: 0 }],
    ["non-number limit", { limit: "10" }],
    ["maxKeys zero", { maxKeys: 0 }],
    ["maxKeys too large", { maxKeys: 1_000_001 }],
    ["keyGenerator not a function", { keyGenerator: "ip" }],
    ["skip not a function", { skip: true }],
    ["empty message", { message: "" }],
    ["message too long", { message: "x".repeat(1025) }],
    ["status below 400", { statusCode: 302 }],
    ["status above 599", { statusCode: 600 }],
    ["non-boolean standardHeaders", { standardHeaders: 1 }],
    ["unknown key", { windowMS: 1000 }],
  ])("throws ConfigurationError for %s", (_label, options) => {
    expect(() => createRateLimitMiddleware(options)).toThrow(ConfigurationError);
  });

  it("defaults to 100 requests per 60 seconds", () => {
    const s = resolveRateLimitSettings(undefined);
    expect(s.limit).toBe(100);
    expect(s.windowMs).toBe(60_000);
    expect(s.statusCode).toBe(429);
  });
});

describe("rateLimit: boundary conditions", () => {
  it("accepts the exact maximum safe window length", () => {
    expect(() => resolveRateLimitSettings({ windowMs: 2_147_483_647 })).not.toThrow();
  });

  it("limit of 1 allows exactly one request per window", () => {
    const clock = manualClock();
    const mw = createRateLimitMiddleware({ limit: 1, windowMs: 100 }, clock.now);
    expect(run(mw, req(), createResponse()).nextCalls).toBe(1);
    expect(run(mw, req(), createResponse()).nextCalls).toBe(0);
    clock.advance(99);
    expect(run(mw, req(), createResponse()).nextCalls).toBe(0);
    clock.advance(1);
    expect(run(mw, req(), createResponse()).nextCalls).toBe(1);
  });
});
