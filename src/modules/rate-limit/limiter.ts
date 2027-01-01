import { performance } from "node:perf_hooks";
import type { RequestHandler } from "express";
import type { Middleware, RequestLike, ResponseLike } from "../../core/types.js";
import { asExpressHandler, toExpressRequest } from "../../core/compose.js";
import {
  MAX_TIMER_MS,
  RATE_LIMIT_DEFAULT_LIMIT,
  RATE_LIMIT_DEFAULT_MAX_KEYS,
  RATE_LIMIT_DEFAULT_WINDOW_MS,
  RATE_LIMIT_MAX_KEYS_CEILING,
} from "../../core/defaults.js";
import {
  assertBoolean,
  assertFunction,
  assertIntegerInRange,
  assertKnownKeys,
  fail,
  requireOptionsObject,
} from "../../utils/validation.js";
import { MemoryStore, type Clock, type HitResult } from "./memory-store.js";
import { assertValidKey, defaultKey } from "./key-generator.js";
import type { RateLimitOptions } from "./types.js";
import type { Request } from "express";

const MODULE = "rateLimit";
const KNOWN_KEYS = [
  "windowMs",
  "limit",
  "keyGenerator",
  "skip",
  "standardHeaders",
  "legacyHeaders",
  "message",
  "statusCode",
  "maxKeys",
];
const MAX_MESSAGE_LENGTH = 1024;

export interface RateLimitSettings {
  readonly windowMs: number;
  readonly limit: number;
  readonly maxKeys: number;
  readonly keyGenerator: (req: Request) => unknown;
  readonly skip: ((req: Request) => boolean) | undefined;
  readonly standardHeaders: boolean;
  readonly legacyHeaders: boolean;
  readonly message: string;
  readonly statusCode: number;
}

export function resolveRateLimitSettings(input: unknown): RateLimitSettings {
  const opts = requireOptionsObject(MODULE, input);
  assertKnownKeys(MODULE, opts, KNOWN_KEYS);

  const windowMs =
    opts.windowMs === undefined
      ? RATE_LIMIT_DEFAULT_WINDOW_MS
      : assertIntegerInRange(MODULE, "windowMs", opts.windowMs, 1, MAX_TIMER_MS);
  const limit =
    opts.limit === undefined
      ? RATE_LIMIT_DEFAULT_LIMIT
      : assertIntegerInRange(MODULE, "limit", opts.limit, 1, MAX_TIMER_MS);
  const maxKeys =
    opts.maxKeys === undefined
      ? RATE_LIMIT_DEFAULT_MAX_KEYS
      : assertIntegerInRange(MODULE, "maxKeys", opts.maxKeys, 1, RATE_LIMIT_MAX_KEYS_CEILING);

  const keyGenerator =
    opts.keyGenerator === undefined
      ? (req: Request): unknown => defaultKey(req as unknown as RequestLike)
      : assertFunction<(req: Request) => unknown>(MODULE, "keyGenerator", opts.keyGenerator);
  const skip =
    opts.skip === undefined ? undefined : assertFunction<(req: Request) => boolean>(MODULE, "skip", opts.skip);

  const standardHeaders =
    opts.standardHeaders === undefined ? true : assertBoolean(MODULE, "standardHeaders", opts.standardHeaders);
  const legacyHeaders =
    opts.legacyHeaders === undefined ? false : assertBoolean(MODULE, "legacyHeaders", opts.legacyHeaders);

  let message = "Too many requests, please try again later.";
  if (opts.message !== undefined) {
    if (typeof opts.message !== "string" || opts.message.length === 0 || opts.message.length > MAX_MESSAGE_LENGTH) {
      fail(MODULE, "message", `must be a non-empty string of at most ${MAX_MESSAGE_LENGTH} characters`);
    }
    message = opts.message;
  }

  const statusCode =
    opts.statusCode === undefined ? 429 : assertIntegerInRange(MODULE, "statusCode", opts.statusCode, 400, 599);

  return { windowMs, limit, maxKeys, keyGenerator, skip, standardHeaders, legacyHeaders, message, statusCode };
}

const monotonicClock: Clock = () => performance.now();

function setRateLimitHeaders(
  res: ResponseLike,
  settings: RateLimitSettings,
  hit: HitResult,
  now: number,
): void {
  const remaining = Math.max(0, settings.limit - hit.count);
  const retryMs = Math.max(0, hit.resetAt - now);
  const resetSeconds = Math.ceil(retryMs / 1000);
  if (settings.standardHeaders) {
    res.setHeader("RateLimit-Limit", String(settings.limit));
    res.setHeader("RateLimit-Remaining", String(remaining));
    res.setHeader("RateLimit-Reset", String(resetSeconds));
  }
  if (settings.legacyHeaders) {
    res.setHeader("X-RateLimit-Limit", String(settings.limit));
    res.setHeader("X-RateLimit-Remaining", String(remaining));
    res.setHeader("X-RateLimit-Reset", String(Math.floor((Date.now() + retryMs) / 1000)));
  }
}

function reject(res: ResponseLike, settings: RateLimitSettings, resetSeconds: number): void {
  res.statusCode = settings.statusCode;
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Content-Length", String(Buffer.byteLength(settings.message)));
  res.setHeader("Retry-After", String(Math.max(1, resetSeconds)));
  res.end(settings.message);
}

/**
 * Internal factory. `clock` is injectable so tests can drive the window deterministically;
 * the public API always uses the monotonic clock.
 */
export function createRateLimitMiddleware(input: unknown, clock: Clock = monotonicClock): Middleware {
  const settings = resolveRateLimitSettings(input);
  const store = new MemoryStore(settings.maxKeys, clock);

  return (req, res, next) => {
    let hit: HitResult | undefined;
    try {
      const expressReq = toExpressRequest(req);
      if (settings.skip === undefined || !settings.skip(expressReq)) {
        const key = assertValidKey(settings.keyGenerator(expressReq));
        hit = store.increment(key, settings.windowMs, settings.limit);
      }
    } catch (err) {
      next(err);
      return;
    }

    if (hit === undefined) {
      next();
      return;
    }

    const now = clock();
    try {
      setRateLimitHeaders(res, settings, hit, now);
      if (hit.count > settings.limit) {
        reject(res, settings, Math.ceil(Math.max(0, hit.resetAt - now) / 1000));
        return;
      }
    } catch (err) {
      next(err);
      return;
    }
    next();
  };
}

/** Standalone fixed-window rate-limit middleware. */
export function rateLimit(options?: RateLimitOptions): RequestHandler {
  return asExpressHandler(createRateLimitMiddleware(options));
}
