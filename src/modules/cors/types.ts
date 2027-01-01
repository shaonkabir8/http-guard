import type { Request } from "express";

export type CorsOriginOption =
  | boolean
  | string
  | readonly string[]
  | ((origin: string, req: Request) => boolean);

export interface CorsOptions {
  /** `false` (default) disables CORS. `true` or `"*"` allows any origin (not with credentials). */
  origin?: CorsOriginOption | undefined;
  credentials?: boolean | undefined;
  methods?: readonly string[] | undefined;
  /** Defaults to reflecting the browser's Access-Control-Request-Headers on preflight. */
  allowedHeaders?: readonly string[] | undefined;
  exposedHeaders?: readonly string[] | undefined;
  /** Preflight cache lifetime in seconds (0–86400). Browsers may cap this lower. */
  maxAge?: number | undefined;
  optionsSuccessStatus?: 200 | 204 | undefined;
}
