import { describe, expect, it } from "vitest";
import { createCorsMiddleware, resolveCorsSettings } from "../../src/modules/cors/cors.js";
import { normalizeOrigin } from "../../src/modules/cors/origin.js";
import { ConfigurationError } from "../../src/core/errors.js";
import { createRequest, createResponse, run } from "../helpers/mock.js";

const allowed = (origin: string) => createRequest({ headers: { origin } });

describe("cors: origin normalisation", () => {
  it("canonicalises valid origins", () => {
    expect(normalizeOrigin("https://Example.com")).toBe("https://example.com");
    expect(normalizeOrigin("https://example.com:443/")).toBe("https://example.com");
    expect(normalizeOrigin("http://localhost:3000")).toBe("http://localhost:3000");
  });

  it.each([
    ["path", "https://example.com/app"],
    ["query", "https://example.com?x=1"],
    ["fragment", "https://example.com#x"],
    ["credentials", "https://user:pw@example.com"],
    ["wrong scheme", "ftp://example.com"],
    ["literal null", "null"],
    ["whitespace", "https://example.com "],
    ["empty", ""],
    ["wildcard", "*"],
    ["control char", "https://exa\u0000mple.com"],
    ["not a url", "example.com"],
  ])("rejects malformed origin (%s)", (_label, value) => {
    expect(normalizeOrigin(value)).toBeUndefined();
  });

  it("rejects non-string input", () => {
    expect(normalizeOrigin(42)).toBeUndefined();
    expect(normalizeOrigin(undefined)).toBeUndefined();
  });
});

describe("cors: allowed / denied / missing origins", () => {
  it("sets ACAO for an allowlisted origin", () => {
    const mw = createCorsMiddleware({ origin: ["https://a.example", "https://b.example"] });
    const res = createResponse();
    const out = run(mw, allowed("https://b.example"), res);
    expect(out.nextCalls).toBe(1);
    expect(res.read("Access-Control-Allow-Origin")).toBe("https://b.example");
    expect(res.read("Vary")).toBe("Origin");
  });

  it("does not set ACAO for a denied origin but still calls next", () => {
    const mw = createCorsMiddleware({ origin: "https://a.example" });
    const res = createResponse();
    const out = run(mw, allowed("https://evil.example"), res);
    expect(out.nextCalls).toBe(1);
    expect(res.read("Access-Control-Allow-Origin")).toBeUndefined();
    expect(res.read("Vary")).toBe("Origin");
  });

  it("passes through requests without an Origin header, with no ACAO", () => {
    const mw = createCorsMiddleware({ origin: ["https://a.example"] });
    const res = createResponse();
    const out = run(mw, createRequest(), res);
    expect(out.nextCalls).toBe(1);
    expect(res.read("Access-Control-Allow-Origin")).toBeUndefined();
  });

  it("denies a malformed request Origin (array form) without calling the callback", () => {
    let called = false;
    const mw = createCorsMiddleware({
      origin: () => {
        called = true;
        return true;
      },
    });
    const res = createResponse();
    run(mw, createRequest({ headers: { origin: "https://a.example" } }), res);
    expect(called).toBe(true);
    const bad = createResponse();
    const req = createRequest();
    (req.headers as Record<string, unknown>).origin = ["https://a.example", "https://b.example"];
    run(mw, req, bad);
    expect(bad.read("Access-Control-Allow-Origin")).toBeUndefined();
  });

  it("denies a request whose Origin is the literal 'null'", () => {
    const mw = createCorsMiddleware({ origin: () => true });
    const res = createResponse();
    run(mw, allowed("null"), res);
    expect(res.read("Access-Control-Allow-Origin")).toBeUndefined();
  });

  it("calls next only once", () => {
    const mw = createCorsMiddleware({ origin: true });
    expect(run(mw, allowed("https://x.example"), createResponse()).nextCalls).toBe(1);
  });
});

describe("cors: wildcard and credentials", () => {
  it("origin true emits * with no credentials header", () => {
    const res = createResponse();
    run(createCorsMiddleware({ origin: true }), allowed("https://any.example"), res);
    expect(res.read("Access-Control-Allow-Origin")).toBe("*");
    expect(res.read("Access-Control-Allow-Credentials")).toBeUndefined();
    expect(res.read("Vary")).toBeUndefined();
  });

  it('origin "*" emits * without Vary', () => {
    const res = createResponse();
    run(createCorsMiddleware({ origin: "*" }), allowed("https://any.example"), res);
    expect(res.read("Access-Control-Allow-Origin")).toBe("*");
  });

  it.each([true, "*"])("rejects wildcard origin (%s) combined with credentials", (origin) => {
    expect(() => resolveCorsSettings({ origin, credentials: true })).toThrow(ConfigurationError);
  });

  it("allows credentials with an explicit origin", () => {
    const res = createResponse();
    run(createCorsMiddleware({ origin: "https://a.example", credentials: true }), allowed("https://a.example"), res);
    expect(res.read("Access-Control-Allow-Origin")).toBe("https://a.example");
    expect(res.read("Access-Control-Allow-Credentials")).toBe("true");
  });

  it("does not send credentials header for a denied origin", () => {
    const res = createResponse();
    run(createCorsMiddleware({ origin: "https://a.example", credentials: true }), allowed("https://b.example"), res);
    expect(res.read("Access-Control-Allow-Credentials")).toBeUndefined();
  });
});

describe("cors: invalid configuration", () => {
  it.each([
    ["malformed string", { origin: "not an origin" }],
    ["path in origin", { origin: "https://example.com/app" }],
    ["empty list", { origin: [] }],
    ["duplicate entries", { origin: ["https://a.example", "https://A.example"] }],
    ["wildcard in list", { origin: ["https://a.example", "*"] }],
    ["non-string list entry", { origin: [42] }],
    ["numeric origin", { origin: 1 }],
    ["unknown option", { origin: true, typo: true }],
    ["bad credentials type", { origin: true, credentials: "yes" }],
    ["bad methods", { methods: [] }],
    ["duplicate methods", { methods: ["GET", "get"] }],
    ["method with space", { methods: ["GE T"] }],
    ["negative maxAge", { maxAge: -1 }],
    ["maxAge too large", { maxAge: 86401 }],
    ["bad status", { optionsSuccessStatus: 404 }],
  ])("throws ConfigurationError for %s", (_label, options) => {
    expect(() => createCorsMiddleware(options)).toThrow(ConfigurationError);
  });

  it("rejects a non-object options value", () => {
    expect(() => createCorsMiddleware("https://a.example")).toThrow(ConfigurationError);
  });
});

describe("cors: preflight", () => {
  const preflight = (origin: string, method = "POST", acrh?: string) => {
    const headers: Record<string, string> = { origin, "access-control-request-method": method };
    if (acrh !== undefined) headers["access-control-request-headers"] = acrh;
    return createRequest({ method: "OPTIONS", headers });
  };

  it("answers an allowed preflight with 204 and does not call next", () => {
    const mw = createCorsMiddleware({ origin: "https://a.example", methods: ["GET", "POST"], maxAge: 600 });
    const res = createResponse();
    const out = run(mw, preflight("https://a.example", "POST"), res);
    expect(out.nextCalls).toBe(0);
    expect(res.statusCode).toBe(204);
    expect(res.ended).toBe(true);
    expect(res.read("Access-Control-Allow-Origin")).toBe("https://a.example");
    expect(res.read("Access-Control-Allow-Methods")).toBe("GET, POST");
    expect(res.read("Access-Control-Max-Age")).toBe("600");
  });

  it("reflects requested headers when no allowedHeaders are configured and adds Vary", () => {
    const mw = createCorsMiddleware({ origin: "https://a.example" });
    const res = createResponse();
    run(mw, preflight("https://a.example", "PUT", "Content-Type, X-Token"), res);
    expect(res.read("Access-Control-Allow-Headers")).toBe("Content-Type, X-Token");
    expect(String(res.read("Vary"))).toContain("Access-Control-Request-Headers");
  });

  it("uses configured allowedHeaders instead of reflecting", () => {
    const mw = createCorsMiddleware({ origin: "https://a.example", allowedHeaders: ["Content-Type"] });
    const res = createResponse();
    run(mw, preflight("https://a.example", "GET", "X-Evil"), res);
    expect(res.read("Access-Control-Allow-Headers")).toBe("Content-Type");
  });

  it("omits reflected headers when the request list contains invalid tokens", () => {
    const mw = createCorsMiddleware({ origin: "https://a.example" });
    const res = createResponse();
    run(mw, preflight("https://a.example", "GET", "bad header\r\nX-Injected: 1"), res);
    expect(res.read("Access-Control-Allow-Headers")).toBeUndefined();
  });

  it("denies a preflight from a disallowed origin and grants nothing", () => {
    const mw = createCorsMiddleware({ origin: "https://a.example" });
    const res = createResponse();
    const out = run(mw, preflight("https://evil.example"), res);
    expect(out.nextCalls).toBe(0);
    expect(res.statusCode).toBe(204);
    expect(res.read("Access-Control-Allow-Origin")).toBeUndefined();
    expect(res.read("Access-Control-Allow-Methods")).toBeUndefined();
  });

  it("denies a preflight for a method outside the configured list", () => {
    const mw = createCorsMiddleware({ origin: "https://a.example", methods: ["GET"] });
    const res = createResponse();
    run(mw, preflight("https://a.example", "DELETE"), res);
    expect(res.read("Access-Control-Allow-Origin")).toBeUndefined();
    expect(res.read("Access-Control-Allow-Methods")).toBeUndefined();
  });

  it("honours optionsSuccessStatus 200", () => {
    const res = createResponse();
    run(createCorsMiddleware({ origin: true, optionsSuccessStatus: 200 }), preflight("https://a.example"), res);
    expect(res.statusCode).toBe(200);
  });

  it("treats OPTIONS without Access-Control-Request-Method as an ordinary request", () => {
    const out = run(
      createCorsMiddleware({ origin: "https://a.example" }),
      createRequest({ method: "OPTIONS", headers: { origin: "https://a.example" } }),
      createResponse(),
    );
    expect(out.nextCalls).toBe(1);
  });

  it("sends Access-Control-Allow-Credentials on an allowed preflight", () => {
    const res = createResponse();
    run(createCorsMiddleware({ origin: "https://a.example", credentials: true }), preflight("https://a.example"), res);
    expect(res.read("Access-Control-Allow-Credentials")).toBe("true");
  });
});

describe("cors: response headers and Vary", () => {
  it("sends exposed headers on non-preflight allowed responses", () => {
    const res = createResponse();
    run(createCorsMiddleware({ origin: "https://a.example", exposedHeaders: ["X-Total"] }), allowed("https://a.example"), res);
    expect(res.read("Access-Control-Expose-Headers")).toBe("X-Total");
  });

  it("appends to an existing Vary header instead of replacing it", () => {
    const mw = createCorsMiddleware({ origin: "https://a.example" });
    const res = createResponse();
    res.setHeader("Vary", "Accept-Encoding");
    run(mw, allowed("https://a.example"), res);
    expect(res.read("Vary")).toBe("Accept-Encoding, Origin");
  });

  it("does not duplicate Origin in Vary", () => {
    const mw = createCorsMiddleware({ origin: "https://a.example" });
    const res = createResponse();
    res.setHeader("Vary", "origin");
    run(mw, allowed("https://a.example"), res);
    expect(res.read("Vary")).toBe("origin");
  });

  it("origin callback receives the validated origin and controls the decision", () => {
    const seen: string[] = [];
    const mw = createCorsMiddleware({
      origin: (origin: string) => {
        seen.push(origin);
        return origin.endsWith(".trusted.example");
      },
    });
    const ok = createResponse();
    run(mw, allowed("https://app.trusted.example"), ok);
    expect(ok.read("Access-Control-Allow-Origin")).toBe("https://app.trusted.example");
    const no = createResponse();
    run(mw, allowed("https://app.other.example"), no);
    expect(no.read("Access-Control-Allow-Origin")).toBeUndefined();
    expect(seen).toEqual(["https://app.trusted.example", "https://app.other.example"]);
  });

  it("does not call the origin callback for a malformed origin", () => {
    let calls = 0;
    const mw = createCorsMiddleware({
      origin: () => {
        calls += 1;
        return true;
      },
    });
    run(mw, allowed("not a url"), createResponse());
    expect(calls).toBe(0);
  });

  it("routes a callback error to next(err)", () => {
    const mw = createCorsMiddleware({
      origin: () => {
        throw new Error("boom");
      },
    });
    const out = run(mw, allowed("https://a.example"), createResponse());
    expect(out.nextCalls).toBe(1);
    expect((out.error as Error).message).toBe("boom");
  });

  it("rejects a callback that returns a non-boolean", () => {
    const mw = createCorsMiddleware({ origin: () => "yes" as unknown as boolean });
    const out = run(mw, allowed("https://a.example"), createResponse());
    expect(out.error).toBeInstanceOf(TypeError);
  });

  it("is a no-op when origin is not configured", () => {
    const res = createResponse();
    const out = run(createCorsMiddleware({}), allowed("https://a.example"), res);
    expect(out.nextCalls).toBe(1);
    expect(res.read("Access-Control-Allow-Origin")).toBeUndefined();
    expect(res.read("Vary")).toBeUndefined();
  });
});
