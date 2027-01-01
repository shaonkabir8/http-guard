import type { RequestHandler } from "express";
import type { Middleware } from "../../core/types.js";
import { asExpressHandler } from "../../core/compose.js";
import { CORS_DEFAULT_METHODS, CORS_MAX_AGE_CEILING_SECONDS } from "../../core/defaults.js";
import {
  assertBoolean,
  assertIntegerInRange,
  assertKnownKeys,
  assertTokenList,
  fail,
  requireOptionsObject,
} from "../../utils/validation.js";
import { resolveOriginPolicy } from "./origin.js";
import { applyCorsPlan, planCors, type CorsSettings } from "./preflight.js";
import type { CorsOptions } from "./types.js";

const MODULE = "cors";
const KNOWN_KEYS = [
  "origin",
  "credentials",
  "methods",
  "allowedHeaders",
  "exposedHeaders",
  "maxAge",
  "optionsSuccessStatus",
];

export function resolveCorsSettings(input: unknown): CorsSettings {
  const opts = requireOptionsObject(MODULE, input);
  assertKnownKeys(MODULE, opts, KNOWN_KEYS);

  const credentials = opts.credentials === undefined ? false : assertBoolean(MODULE, "credentials", opts.credentials);
  const policy = resolveOriginPolicy(opts.origin, credentials);

  const methods =
    opts.methods === undefined
      ? [...CORS_DEFAULT_METHODS]
      : assertTokenList(MODULE, "methods", opts.methods).map((m) => m.toUpperCase());
  if (new Set(methods).size !== methods.length) fail(MODULE, "methods", "duplicate method after normalisation");

  const allowedHeaders =
    opts.allowedHeaders === undefined ? undefined : assertTokenList(MODULE, "allowedHeaders", opts.allowedHeaders);
  const exposedHeaders =
    opts.exposedHeaders === undefined
      ? []
      : assertTokenList(MODULE, "exposedHeaders", opts.exposedHeaders, true);
  const maxAge =
    opts.maxAge === undefined
      ? undefined
      : assertIntegerInRange(MODULE, "maxAge", opts.maxAge, 0, CORS_MAX_AGE_CEILING_SECONDS);

  let optionsSuccessStatus: 200 | 204 = 204;
  if (opts.optionsSuccessStatus !== undefined) {
    if (opts.optionsSuccessStatus !== 200 && opts.optionsSuccessStatus !== 204) {
      fail(MODULE, "optionsSuccessStatus", "must be 200 or 204");
    }
    optionsSuccessStatus = opts.optionsSuccessStatus;
  }

  return { policy, credentials, methods, allowedHeaders, exposedHeaders, maxAge, optionsSuccessStatus };
}

/** Internal factory shared by the standalone and unified APIs. */
export function createCorsMiddleware(input: unknown): Middleware {
  const settings = resolveCorsSettings(input);
  return (req, res, next) => {
    if (settings.policy.kind === "disabled") {
      next();
      return;
    }
    let preflight = false;
    try {
      const plan = planCors(settings, req);
      applyCorsPlan(res, plan);
      preflight = plan.preflight;
    } catch (err) {
      next(err);
      return;
    }
    if (preflight) {
      res.statusCode = settings.optionsSuccessStatus;
      res.end();
      return;
    }
    next();
  };
}

/** Standalone CORS middleware. */
export function cors(options?: CorsOptions): RequestHandler {
  return asExpressHandler(createCorsMiddleware(options));
}
