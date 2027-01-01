import type { RequestHandler } from "express";
import type { Middleware, SecureOptions } from "./core/types.js";
import { asExpressHandler, compose } from "./core/compose.js";
import { resolveToggle } from "./core/config.js";
import { createCorsMiddleware } from "./modules/cors/cors.js";
import { createHeadersMiddleware } from "./modules/headers/headers.js";
import { createRateLimitMiddleware } from "./modules/rate-limit/limiter.js";
import { assertKnownKeys, requireOptionsObject } from "./utils/validation.js";

const MODULE = "secure";

/**
 * Unified middleware. Order: security headers → CORS → rate limiting → application.
 * Headers run first so that preflight responses and rate-limit rejections also carry them.
 */
export function secure(options?: SecureOptions): RequestHandler {
  const opts = requireOptionsObject(MODULE, options);
  assertKnownKeys(MODULE, opts, ["cors", "headers", "rateLimit"]);

  const stack: Middleware[] = [];

  const headersToggle = resolveToggle("headers", opts.headers);
  if (headersToggle.enabled) stack.push(createHeadersMiddleware(headersToggle.options));

  const corsToggle = resolveToggle("cors", opts.cors);
  if (corsToggle.enabled) stack.push(createCorsMiddleware(corsToggle.options));

  const rateToggle = resolveToggle("rateLimit", opts.rateLimit);
  if (rateToggle.enabled) stack.push(createRateLimitMiddleware(rateToggle.options));

  return asExpressHandler(compose(stack));
}
