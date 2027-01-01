import type { IncomingHttpHeaders } from "node:http";
import type { CorsOptions } from "../modules/cors/types.js";
import type { HeadersOptions } from "../modules/headers/types.js";
import type { RateLimitOptions } from "../modules/rate-limit/types.js";

export type { CorsOptions } from "../modules/cors/types.js";
export type { HeadersOptions } from "../modules/headers/types.js";
export type { RateLimitOptions } from "../modules/rate-limit/types.js";

export interface SecureOptions {
  cors?: CorsOptions | boolean | undefined;
  headers?: HeadersOptions | boolean | undefined;
  rateLimit?: RateLimitOptions | boolean | undefined;
}

/**
 * Minimal structural request/response shapes used internally. They are satisfied by
 * Express's Request/Response, so the runtime never imports Express.
 */
export interface RequestLike {
  readonly method: string;
  readonly headers: IncomingHttpHeaders;
  readonly ip?: string | undefined;
  readonly socket?: { readonly remoteAddress?: string | undefined } | undefined;
}

export interface ResponseLike {
  statusCode: number;
  getHeader(name: string): unknown;
  setHeader(name: string, value: number | string | readonly string[]): unknown;
  end(chunk?: string): unknown;
}

export type NextFunction = (err?: unknown) => void;

export type Middleware = (req: RequestLike, res: ResponseLike, next: NextFunction) => void;
