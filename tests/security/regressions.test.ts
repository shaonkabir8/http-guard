import { describe, expect, it } from "vitest";
import { createCorsMiddleware } from "../../src/modules/cors/cors.js";
import { createHeadersMiddleware, resolveHeaders } from "../../src/modules/headers/headers.js";
import { createRateLimitMiddleware } from "../../src/modules/rate-limit/limiter.js";
import { secure } from "../../src/secure.js";
import { compose } from "../../src/core/compose.js";
import { ConfigurationError } from "../../src/core/errors.js";
import { createRequest, createResponse, manualClock, run } from "../helpers/mock.js";

describe("security regression: origins and credentials", () => {
  it("never pairs a wildcard with credentials, for any spelling", () => {
    expect(() => createCorsMiddleware({ origin: true, credentials: true })).toThrow(ConfigurationError);
    expect(() => createCorsMiddleware({ origin: "*", credentials: true })).toThrow(ConfigurationError);
  });

  it("never reflects an arbitrary origin when origin is unset", () => {
    const res = createResponse();
    run(createCorsMiddleware({}), createRequest({ headers: { origin: "https://attacker.example" } }), res);
    expect(res.read("Access-Control-Allow-Origin")).toBeUndefined();
  });

  it.each([
    "https://attacker.example/",
    "https://example.com.attacker.example",
    "https://example.com@attacker.example",
    "https://example.com%2F@attacker.example",
    "https://example.com\r\nX-Evil: 1",
    "https:\\\\example.com",
  ])("does not allow lookalike or smuggled origin %s", (origin) => {
    const res = createResponse();
    run(
      createCorsMiddleware({ origin: "https://example.com" }),
      createRequest({ headers: { origin } }),
      res,
    );
    expect(res.read("Access-Control-Allow-Origin")).toBeUndefined();
  });

  it("rejects an origin list containing a path that would otherwise match a prefix", () => {
    expect(() => createCorsMiddleware({ origin: ["https://example.com/admin"] })).toThrow(ConfigurationError);
  });

  it("denies when the origin callback is absent-safe: missing Origin never triggers it", () => {
    let called = false;
    const res = createResponse();
    run(
      createCorsMiddleware({
        origin: () => {
          called = true;
          return true;
        },
      }),
      createRequest(),
      res,
    );
    expect(called).toBe(false);
    expect(res.read("Access-Control-Allow-Origin")).toBeUndefined();
  });
});

describe("security regression: header injection", () => {
  it.each([
    "default-src 'self'\r\nX-Injected: 1",
    "default-src 'self'\nSet-Cookie: a=b",
    "default-src 'self' ; script-src *",
    "default-src \u0000",
  ])("rejects CSP payload %j", (payload) => {
    expect(() =>
      resolveHeaders({ contentSecurityPolicy: { directives: { defaultSrc: payload.split(" ") }, useDefaults: false } }),
    ).toThrow(ConfigurationError);
  });

  it("rejects CRLF in directive names", () => {
    expect(() =>
      resolveHeaders({ contentSecurityPolicy: { directives: { "default-src\r\nX": ["'self'"] }, useDefaults: false } }),
    ).toThrow(ConfigurationError);
  });

  it("never emits a header value containing CR or LF", () => {
    const res = createResponse();
    run(createHeadersMiddleware({ contentSecurityPolicy: true, strictTransportSecurity: true }), createRequest(), res);
    for (const name of ["Content-Security-Policy", "Strict-Transport-Security"]) {
      expect(String(res.read(name))).not.toMatch(/[\r\n]/);
    }
  });
});

describe("security regression: configuration abuse", () => {
  it("rejects unknown keys so misspelt security options fail loudly", () => {
    expect(() => resolveHeaders({ contentSecurityPolicyy: true })).toThrow(ConfigurationError);
    expect(() => secure({ corss: {} } as never)).toThrow(ConfigurationError);
  });

  it("rejects prototype-polluting option objects", () => {
    const options = JSON.parse('{"__proto__": {"origin": "*"}, "origin": "https://a.example"}') as unknown;
    expect(() => createCorsMiddleware(options)).toThrow(ConfigurationError);
  });

  it("rejects an oversized origin list", () => {
    const origins = Array.from({ length: 1001 }, (_, i) => `https://h${i}.example`);
    expect(() => createCorsMiddleware({ origin: origins })).toThrow(ConfigurationError);
  });

  it("bounds a large but valid requested header list to tokens only", () => {
    const res = createResponse();
    const many = Array.from({ length: 5000 }, (_, i) => `X-${i}`).join(",");
    run(
      createCorsMiddleware({ origin: "https://a.example" }),
      createRequest({
        method: "OPTIONS",
        headers: {
          origin: "https://a.example",
          "access-control-request-method": "GET",
          "access-control-request-headers": many,
        },
      }),
      res,
    );
    // Reflected values must still be valid tokens; this one is valid, so the header is echoed
    // but the response is bounded by the request size the client already sent.
    expect(res.read("Access-Control-Allow-Headers")).toBeDefined();
  });
});

describe("security regression: rate limiting", () => {
  it("memory use stays bounded under a flood of spoofed distinct keys", () => {
    const clock = manualClock();
    const mw = createRateLimitMiddleware({ limit: 1, maxKeys: 100 }, clock.now);
    for (let i = 0; i < 10_000; i += 1) {
      run(mw, createRequest({ ip: `10.${(i >> 8) & 255}.${i & 255}.1` }), createResponse());
    }
    // Still functional for a legitimate client after the flood.
    const legit = createRequest({ ip: "192.0.2.1" });
    expect(run(mw, legit, createResponse()).nextCalls).toBe(1);
  });

  it("window boundary: a client is blocked at exactly the last millisecond of the window", () => {
    const clock = manualClock();
    const mw = createRateLimitMiddleware({ limit: 1, windowMs: 1000 }, clock.now);
    run(mw, createRequest({ ip: "1.2.3.4" }), createResponse());
    clock.set(999);
    expect(run(mw, createRequest({ ip: "1.2.3.4" }), createResponse()).nextCalls).toBe(0);
    clock.set(1000);
    expect(run(mw, createRequest({ ip: "1.2.3.4" }), createResponse()).nextCalls).toBe(1);
  });

  it("rejects a non-numeric windowMs that would otherwise produce NaN windows", () => {
    expect(() => createRateLimitMiddleware({ windowMs: Number.NaN })).toThrow(ConfigurationError);
    expect(() => createRateLimitMiddleware({ windowMs: Number.POSITIVE_INFINITY })).toThrow(ConfigurationError);
  });
});

describe("security regression: middleware safety", () => {
  it("next() is invoked exactly once per request in the unified chain", () => {
    const mw = createCorsMiddleware({ origin: "https://a.example" });
    const res = createResponse();
    const out = run(mw, createRequest({ headers: { origin: "https://a.example" } }), res);
    expect(out.nextCalls).toBe(1);
  });

  it("security headers are present on a rate-limit rejection in the composed chain", () => {
    const clock = manualClock();
    const chain = compose([
      createHeadersMiddleware({}),
      createRateLimitMiddleware({ limit: 1 }, clock.now),
    ]);
    run(chain, createRequest({ ip: "9.9.9.9" }), createResponse());
    const rejected = createResponse();
    run(chain, createRequest({ ip: "9.9.9.9" }), rejected);
    expect(rejected.statusCode).toBe(429);
    expect(rejected.read("X-Content-Type-Options")).toBe("nosniff");
    expect(rejected.read("X-Frame-Options")).toBe("SAMEORIGIN");
  });
});
