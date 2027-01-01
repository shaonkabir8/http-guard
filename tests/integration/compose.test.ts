import { describe, expect, it } from "vitest";
import { compose } from "../../src/core/compose.js";
import { resolveToggle } from "../../src/core/config.js";
import { ConfigurationError } from "../../src/core/errors.js";
import { secure } from "../../src/secure.js";
import { createRequest, createResponse } from "../helpers/mock.js";

describe("compose: ordering and error propagation", () => {
  it("runs middleware in order and finishes with done()", () => {
    const order: string[] = [];
    const chain = compose([
      (_q, _s, n) => {
        order.push("a");
        n();
      },
      (_q, _s, n) => {
        order.push("b");
        n();
      },
    ]);
    let finished = false;
    chain(createRequest(), createResponse(), () => {
      finished = true;
    });
    expect(order).toEqual(["a", "b"]);
    expect(finished).toBe(true);
  });

  it("an empty stack simply calls next", () => {
    let called = 0;
    compose([])(createRequest(), createResponse(), () => {
      called += 1;
    });
    expect(called).toBe(1);
  });

  it("stops the chain when a middleware passes an error to next", () => {
    let reached = false;
    const err = new Error("stop");
    const chain = compose([
      (_q, _s, n) => n(err),
      () => {
        reached = true;
      },
    ]);
    let received: unknown;
    chain(createRequest(), createResponse(), (e) => {
      received = e;
    });
    expect(reached).toBe(false);
    expect(received).toBe(err);
  });

  it("converts a synchronous throw into next(err) instead of swallowing it", () => {
    const err = new Error("sync");
    const chain = compose([
      () => {
        throw err;
      },
    ]);
    let received: unknown;
    chain(createRequest(), createResponse(), (e) => {
      received = e;
    });
    expect(received).toBe(err);
  });

  it("throws when a middleware calls next() more than once", () => {
    const chain = compose([
      (_q, _s, n) => {
        n();
        n();
      },
    ]);
    expect(() => chain(createRequest(), createResponse(), () => undefined)).toThrow(/more than once/);
  });

  it("rethrows an error raised after next() has already been called", () => {
    const chain = compose([
      (_q, _s, n) => {
        n();
        throw new Error("late");
      },
    ]);
    expect(() => chain(createRequest(), createResponse(), () => undefined)).toThrow("late");
  });
});

describe("module toggles in secure()", () => {
  it("resolveToggle: undefined and true enable with defaults", () => {
    expect(resolveToggle("m", undefined)).toEqual({ enabled: true, options: {} });
    expect(resolveToggle("m", true)).toEqual({ enabled: true, options: {} });
  });

  it("resolveToggle: false disables", () => {
    expect(resolveToggle("m", false)).toEqual({ enabled: false });
  });

  it("resolveToggle: rejects non-object, non-boolean values", () => {
    expect(() => resolveToggle("m", "yes")).toThrow(ConfigurationError);
    expect(() => resolveToggle("m", 1)).toThrow(ConfigurationError);
  });

  it("secure({}) activates headers and rate limiting with safe defaults", () => {
    const handler = secure({}) as unknown as (
      req: ReturnType<typeof createRequest>,
      res: ReturnType<typeof createResponse>,
      next: () => void,
    ) => void;
    const res = createResponse();
    let called = false;
    handler(createRequest({ ip: "1.1.1.1" }), res, () => {
      called = true;
    });
    expect(called).toBe(true);
    expect(res.read("X-Content-Type-Options")).toBe("nosniff");
    expect(res.read("RateLimit-Limit")).toBe("100");
    // CORS is off by default, so no cross-origin headers are produced.
    expect(res.read("Access-Control-Allow-Origin")).toBeUndefined();
  });

  it("secure({ headers: false, rateLimit: false }) leaves only CORS", () => {
    const handler = secure({ headers: false, rateLimit: false, cors: { origin: "https://a.example" } }) as unknown as (
      req: ReturnType<typeof createRequest>,
      res: ReturnType<typeof createResponse>,
      next: () => void,
    ) => void;
    const res = createResponse();
    handler(createRequest({ headers: { origin: "https://a.example" } }), res, () => undefined);
    expect(res.read("Access-Control-Allow-Origin")).toBe("https://a.example");
    expect(res.read("X-Content-Type-Options")).toBeUndefined();
    expect(res.read("RateLimit-Limit")).toBeUndefined();
  });

  it("secure() with everything disabled is a pass-through", () => {
    const handler = secure({ headers: false, cors: false, rateLimit: false }) as unknown as (
      req: ReturnType<typeof createRequest>,
      res: ReturnType<typeof createResponse>,
      next: () => void,
    ) => void;
    const res = createResponse();
    let called = false;
    handler(createRequest(), res, () => {
      called = true;
    });
    expect(called).toBe(true);
    expect(res.read("X-Content-Type-Options")).toBeUndefined();
  });

  it("secure() rejects unknown top-level keys and invalid module values", () => {
    expect(() => secure({ corss: true } as never)).toThrow(ConfigurationError);
    expect(() => secure({ cors: "on" } as never)).toThrow(ConfigurationError);
    expect(() => secure("strict" as never)).toThrow(ConfigurationError);
  });
});
