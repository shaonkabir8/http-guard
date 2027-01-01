import type { Request } from "express";

export interface RateLimitOptions {
  /** Fixed window length in milliseconds. Default 60000. */
  windowMs?: number | undefined;
  /** Maximum requests per window per client. Default 100. */
  limit?: number | undefined;
  /** Returns the bucket key for a request. Default: Express `req.ip`. Must return a non-empty string. */
  keyGenerator?: ((req: Request) => string) | undefined;
  /** Return true to bypass counting for this request. */
  skip?: ((req: Request) => boolean) | undefined;
  /** RateLimit-Limit / RateLimit-Remaining / RateLimit-Reset. Default true. */
  standardHeaders?: boolean | undefined;
  /** X-RateLimit-* headers. Default false. */
  legacyHeaders?: boolean | undefined;
  /** Response body on rejection. Default "Too many requests, please try again later.". */
  message?: string | undefined;
  /** Rejection status, 400–599. Default 429. */
  statusCode?: number | undefined;
  /**
   * Maximum distinct client keys held in memory (1–1000000). Default 10000.
   * When full, expired keys are purged and then the oldest-inserted key is evicted.
   */
  maxKeys?: number | undefined;
}
