import type { Middleware, NextFunction, RequestLike, ResponseLike } from "../../src/core/types.js";

export interface MockResponse extends ResponseLike {
  body: string;
  ended: boolean;
  read(name: string): unknown;
}

export function createResponse(): MockResponse {
  const store = new Map<string, unknown>();
  const res: MockResponse = {
    statusCode: 200,
    body: "",
    ended: false,
    getHeader(name: string): unknown {
      return store.get(name.toLowerCase());
    },
    setHeader(name: string, value: number | string | readonly string[]): unknown {
      store.set(name.toLowerCase(), Array.isArray(value) ? [...value] : String(value));
      return undefined;
    },
    end(chunk?: string): unknown {
      res.ended = true;
      if (chunk !== undefined) res.body += chunk;
      return undefined;
    },
    read(name: string): unknown {
      return store.get(name.toLowerCase());
    },
  };
  return res;
}

export interface RequestInit {
  method?: string;
  headers?: Record<string, string>;
  ip?: string;
  remoteAddress?: string;
}

export function createRequest(init: RequestInit = {}): RequestLike {
  return {
    method: init.method ?? "GET",
    headers: { ...(init.headers ?? {}) },
    ip: init.ip,
    socket: { remoteAddress: init.remoteAddress ?? init.ip },
  };
}

export interface RunResult {
  nextCalls: number;
  error: unknown;
}

/** Executes a middleware synchronously and records how it called next(). */
export function run(mw: Middleware, req: RequestLike, res: ResponseLike): RunResult {
  const result: RunResult = { nextCalls: 0, error: undefined };
  const next: NextFunction = (err) => {
    result.nextCalls += 1;
    result.error = err;
  };
  mw(req, res, next);
  return result;
}

/** A controllable monotonic clock for deterministic window tests. */
export function manualClock(start = 0): { now: () => number; advance: (ms: number) => void; set: (ms: number) => void } {
  let t = start;
  return {
    now: () => t,
    advance: (ms: number) => {
      t += ms;
    },
    set: (ms: number) => {
      t = ms;
    },
  };
}
