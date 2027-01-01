import { describe, expect, it } from "vitest";
import { createHeadersMiddleware, resolveHeaders } from "../../src/modules/headers/headers.js";
import { buildCspValue, normalizeDirectiveName } from "../../src/modules/headers/directives.js";
import { ConfigurationError } from "../../src/core/errors.js";
import { createRequest, createResponse, run } from "../helpers/mock.js";

const apply = (options?: unknown) => {
  const res = createResponse();
  const out = run(createHeadersMiddleware(options), createRequest(), res);
  return { res, out };
};

describe("headers: defaults", () => {
  it("sets nosniff, SAMEORIGIN and strict-origin-when-cross-origin by default", () => {
    const { res, out } = apply();
    expect(out.nextCalls).toBe(1);
    expect(res.read("X-Content-Type-Options")).toBe("nosniff");
    expect(res.read("X-Frame-Options")).toBe("SAMEORIGIN");
    expect(res.read("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
  });

  it("does not enable CSP, HSTS, CORP or COOP by default", () => {
    const { res } = apply();
    expect(res.read("Content-Security-Policy")).toBeUndefined();
    expect(res.read("Strict-Transport-Security")).toBeUndefined();
    expect(res.read("Cross-Origin-Resource-Policy")).toBeUndefined();
    expect(res.read("Cross-Origin-Opener-Policy")).toBeUndefined();
  });

  it("never emits deprecated X-XSS-Protection", () => {
    const { res } = apply({ contentSecurityPolicy: true, strictTransportSecurity: true });
    expect(res.read("X-XSS-Protection")).toBeUndefined();
  });
});

describe("headers: disabling individual headers", () => {
  it("omits each header when set to false", () => {
    const { res } = apply({ xContentTypeOptions: false, xFrameOptions: false, referrerPolicy: false });
    expect(res.read("X-Content-Type-Options")).toBeUndefined();
    expect(res.read("X-Frame-Options")).toBeUndefined();
    expect(res.read("Referrer-Policy")).toBeUndefined();
  });

  it("supports DENY for X-Frame-Options", () => {
    expect(apply({ xFrameOptions: "DENY" }).res.read("X-Frame-Options")).toBe("DENY");
  });

  it("emits CORP and COOP when configured", () => {
    const { res } = apply({ crossOriginResourcePolicy: "same-site", crossOriginOpenerPolicy: "same-origin" });
    expect(res.read("Cross-Origin-Resource-Policy")).toBe("same-site");
    expect(res.read("Cross-Origin-Opener-Policy")).toBe("same-origin");
  });
});

describe("headers: preservation of application headers", () => {
  it("does not overwrite a header the application already set", () => {
    const res = createResponse();
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    run(createHeadersMiddleware({}), createRequest(), res);
    expect(res.read("X-Frame-Options")).toBe("DENY");
    expect(res.read("Referrer-Policy")).toBe("no-referrer");
    expect(res.read("X-Content-Type-Options")).toBe("nosniff");
  });

  it("leaves unrelated application headers untouched", () => {
    const res = createResponse();
    res.setHeader("X-Custom", "keep-me");
    run(createHeadersMiddleware({}), createRequest(), res);
    expect(res.read("X-Custom")).toBe("keep-me");
  });
});

describe("headers: HSTS", () => {
  it("is opt-in", () => {
    expect(apply().res.read("Strict-Transport-Security")).toBeUndefined();
    expect(apply({ strictTransportSecurity: false }).res.read("Strict-Transport-Security")).toBeUndefined();
  });

  it("true emits the 180-day default", () => {
    expect(apply({ strictTransportSecurity: true }).res.read("Strict-Transport-Security")).toBe("max-age=15552000");
  });

  it("serialises custom maxAge, includeSubDomains and preload", () => {
    const { res } = apply({
      strictTransportSecurity: { maxAge: 31536000, includeSubDomains: true, preload: true },
    });
    expect(res.read("Strict-Transport-Security")).toBe("max-age=31536000; includeSubDomains; preload");
  });

  it.each([
    ["preload without includeSubDomains", { preload: true, maxAge: 31536000 }],
    ["preload with short maxAge", { preload: true, includeSubDomains: true, maxAge: 3600 }],
    ["negative maxAge", { maxAge: -1 }],
    ["fractional maxAge", { maxAge: 1.5 }],
    ["unknown key", { maxage: 10 }],
  ])("rejects invalid HSTS configuration: %s", (_label, hsts) => {
    expect(() => resolveHeaders({ strictTransportSecurity: hsts })).toThrow(ConfigurationError);
  });
});

describe("headers: content security policy", () => {
  it("true applies the conservative default policy", () => {
    const csp = String(apply({ contentSecurityPolicy: true }).res.read("Content-Security-Policy"));
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'self'");
  });

  it("serialises custom camelCase directives over defaults", () => {
    const csp = buildCspValue({ scriptSrc: ["'self'", "https://cdn.example"] }, true);
    expect(csp).toContain("script-src 'self' https://cdn.example");
    expect(csp.match(/script-src /g)).toHaveLength(1);
  });

  it("replaces defaults entirely when useDefaults is false", () => {
    const csp = buildCspValue({ "default-src": ["'none'"] }, false);
    expect(csp).toBe("default-src 'none'");
  });

  it("emits flag directives for empty source lists", () => {
    expect(buildCspValue({ "upgrade-insecure-requests": [] }, false)).toBe("upgrade-insecure-requests");
  });

  it("uses the report-only header when reportOnly is true", () => {
    const { res } = apply({ contentSecurityPolicy: { reportOnly: true } });
    expect(res.read("Content-Security-Policy-Report-Only")).toBeDefined();
    expect(res.read("Content-Security-Policy")).toBeUndefined();
  });

  it("normalises camelCase to kebab-case and rejects duplicate names after normalisation", () => {
    expect(normalizeDirectiveName("defaultSrc")).toBe("default-src");
    expect(() => buildCspValue({ defaultSrc: ["'self'"], "default-src": ["'none'"] }, false)).toThrow(
      ConfigurationError,
    );
  });

  it.each([
    ["semicolon injection", { "script-src": ["'self'; script-src 'unsafe-eval'"] }],
    ["comma injection", { "script-src": ["a.example,b.example"] }],
    ["CRLF header injection", { "script-src": ["'self'\r\nSet-Cookie: x=1"] }],
    ["whitespace inside source", { "script-src": ["a b"] }],
    ["non-string source", { "script-src": [42] }],
    ["invalid directive name", { "script src": ["'self'"] }],
    ["non-array value", { "script-src": "'self'" }],
    ["empty policy", {}],
  ])("rejects %s", (_label, directives) => {
    expect(() => buildCspValue(directives, false)).toThrow(ConfigurationError);
  });

  it("rejects directives that is not a plain object", () => {
    expect(() => resolveHeaders({ contentSecurityPolicy: { directives: ["x"] } })).toThrow(ConfigurationError);
  });
});

describe("headers: invalid configuration", () => {
  it.each([
    ["unknown key", { xFrame: true }],
    ["bad x-frame-options", { xFrameOptions: "ALLOW-FROM https://a.example" }],
    ["bad referrer policy", { referrerPolicy: "anything" }],
    ["bad corp", { crossOriginResourcePolicy: "everyone" }],
    ["bad coop", { crossOriginOpenerPolicy: "open" }],
    ["non-boolean nosniff", { xContentTypeOptions: "yes" }],
  ])("throws for %s", (_label, options) => {
    expect(() => resolveHeaders(options)).toThrow(ConfigurationError);
  });

  it("rejects a non-object options value", () => {
    expect(() => resolveHeaders("strict")).toThrow(ConfigurationError);
  });
});
