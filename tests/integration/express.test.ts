import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import express from "express";
import { cors, headers, rateLimit, secure } from "../../src/index.js";

type ExpressFactory = () => {
  use: (...args: unknown[]) => unknown;
  get: (path: string, handler: (req: unknown, res: { send(b: string): void }) => void) => unknown;
  post: (path: string, handler: (req: unknown, res: { send(b: string): void }) => void) => unknown;
  listen: (port: number, cb: () => void) => Server;
};

/** Boots an app on an ephemeral port and returns a base URL and a closer. */
async function boot(app: unknown): Promise<{ url: string; close: () => Promise<void> }> {
  const server = createServer(app as Parameters<typeof createServer>[0]);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

function buildApp(factory: ExpressFactory | (() => unknown), mount: (app: never) => void) {
  const app = (factory as () => unknown)() as never;
  mount(app);
  return app;
}

describe.each([
  ["Express 5", async () => express as unknown as ExpressFactory],
  ["Express 4", async () => ((await import("express4")) as { default: unknown }).default as ExpressFactory],
])("%s integration", (label, load) => {
  let factory: ExpressFactory;
  beforeAll(async () => {
    factory = (await load()) as ExpressFactory;
    expect(label).toBeTruthy();
  });

  const serve = async (configure: (app: ReturnType<ExpressFactory>) => void) => {
    const app = factory();
    configure(app);
    app.get("/ok", (_req, res) => res.send("ok"));
    return boot(app);
  };

  it("unified secure() applies headers, CORS and allows normal traffic", async () => {
    const srv = await serve((app) =>
      app.use(secure({ cors: { origin: "https://app.example" }, rateLimit: { limit: 50 } })),
    );
    try {
      const r = await fetch(`${srv.url}/ok`, { headers: { Origin: "https://app.example" } });
      expect(r.status).toBe(200);
      expect(await r.text()).toBe("ok");
      expect(r.headers.get("x-content-type-options")).toBe("nosniff");
      expect(r.headers.get("x-frame-options")).toBe("SAMEORIGIN");
      expect(r.headers.get("access-control-allow-origin")).toBe("https://app.example");
      expect(r.headers.get("ratelimit-limit")).toBe("50");
    } finally {
      await srv.close();
    }
  });

  it("answers a preflight with 204 and security headers, without reaching the route", async () => {
    let routeHit = false;
    const app = factory();
    app.use(secure({ cors: { origin: "https://app.example", methods: ["POST"] } }));
    app.post("/items", (_req, res) => {
      routeHit = true;
      res.send("created");
    });
    const srv = await boot(app);
    try {
      const r = await fetch(`${srv.url}/items`, {
        method: "OPTIONS",
        headers: {
          Origin: "https://app.example",
          "Access-Control-Request-Method": "POST",
        },
      });
      expect(r.status).toBe(204);
      expect(r.headers.get("access-control-allow-methods")).toBe("POST");
      expect(r.headers.get("x-content-type-options")).toBe("nosniff");
      expect(routeHit).toBe(false);
    } finally {
      await srv.close();
    }
  });

  it("standalone cors(), headers() and rateLimit() work independently", async () => {
    const srv = await serve((app) => {
      app.use(cors({ origin: "https://a.example" }));
      app.use(headers({ xFrameOptions: "DENY" }));
      app.use(rateLimit({ limit: 1, windowMs: 60_000 }));
    });
    try {
      const first = await fetch(`${srv.url}/ok`, { headers: { Origin: "https://a.example" } });
      expect(first.status).toBe(200);
      expect(first.headers.get("x-frame-options")).toBe("DENY");
      const second = await fetch(`${srv.url}/ok`, { headers: { Origin: "https://a.example" } });
      expect(second.status).toBe(429);
      expect(second.headers.get("retry-after")).not.toBeNull();
      expect(second.headers.get("x-frame-options")).toBe("DENY");
      expect(second.headers.get("access-control-allow-origin")).toBe("https://a.example");
    } finally {
      await srv.close();
    }
  });

  it("propagates synchronous errors from application handlers to Express", async () => {
    const app = factory();
    app.use(secure());
    app.get("/boom", () => {
      throw new Error("handler failed");
    });
    const srv = await boot(app);
    try {
      const r = await fetch(`${srv.url}/boom`);
      expect(r.status).toBe(500);
      expect(r.headers.get("x-content-type-options")).toBe("nosniff");
    } finally {
      await srv.close();
    }
  });

  it("rejects invalid configuration at construction, before serving", () => {
    expect(() => secure({ cors: { origin: true, credentials: true } })).toThrow(/wildcard origin/);
  });
});
