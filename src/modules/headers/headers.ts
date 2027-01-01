import type { RequestHandler } from "express";
import type { Middleware } from "../../core/types.js";
import { asExpressHandler } from "../../core/compose.js";
import {
  DEFAULT_REFERRER_POLICY,
  DEFAULT_X_FRAME_OPTIONS,
  HSTS_DEFAULT_MAX_AGE_SECONDS,
  HSTS_PRELOAD_MIN_MAX_AGE_SECONDS,
  MAX_HSTS_MAX_AGE_SECONDS,
} from "../../core/defaults.js";
import { setHeaderIfAbsent } from "../../utils/headers.js";
import {
  assertBoolean,
  assertEnum,
  assertIntegerInRange,
  assertKnownKeys,
  fail,

  requireOptionsObject,
} from "../../utils/validation.js";
import { buildCspValue } from "./directives.js";
import type { HeadersOptions, ReferrerPolicyValue } from "./types.js";

const MODULE = "headers";
const REFERRER_POLICIES: readonly ReferrerPolicyValue[] = [
  "no-referrer",
  "no-referrer-when-downgrade",
  "origin",
  "origin-when-cross-origin",
  "same-origin",
  "strict-origin",
  "strict-origin-when-cross-origin",
  "unsafe-url",
];
const KNOWN_KEYS = [
  "contentSecurityPolicy",
  "strictTransportSecurity",
  "xContentTypeOptions",
  "xFrameOptions",
  "referrerPolicy",
  "crossOriginResourcePolicy",
  "crossOriginOpenerPolicy",
];

type HeaderEntry = readonly [name: string, value: string];

function resolveHsts(input: unknown): HeaderEntry | undefined {
  if (input === undefined || input === false) return undefined;
  const o = input === true ? {} : requireOptionsObject(MODULE, input);
  assertKnownKeys(MODULE, o, ["maxAge", "includeSubDomains", "preload"]);

  const maxAge =
    o.maxAge === undefined
      ? HSTS_DEFAULT_MAX_AGE_SECONDS
      : assertIntegerInRange(MODULE, "strictTransportSecurity.maxAge", o.maxAge, 0, MAX_HSTS_MAX_AGE_SECONDS);
  const includeSubDomains =
    o.includeSubDomains === undefined
      ? false
      : assertBoolean(MODULE, "strictTransportSecurity.includeSubDomains", o.includeSubDomains);
  const preload =
    o.preload === undefined ? false : assertBoolean(MODULE, "strictTransportSecurity.preload", o.preload);

  if (preload && (!includeSubDomains || maxAge < HSTS_PRELOAD_MIN_MAX_AGE_SECONDS)) {
    fail(
      MODULE,
      "strictTransportSecurity.preload",
      "preload requires includeSubDomains and maxAge of at least 31536000 seconds",
    );
  }

  let value = `max-age=${maxAge}`;
  if (includeSubDomains) value += "; includeSubDomains";
  if (preload) value += "; preload";
  return ["Strict-Transport-Security", value];
}

function resolveCsp(input: unknown): HeaderEntry | undefined {
  if (input === undefined || input === false) return undefined;
  const o = input === true ? {} : requireOptionsObject(MODULE, input);
  assertKnownKeys(MODULE, o, ["directives", "useDefaults", "reportOnly"]);

  const useDefaults =
    o.useDefaults === undefined ? true : assertBoolean(MODULE, "contentSecurityPolicy.useDefaults", o.useDefaults);
  const reportOnly =
    o.reportOnly === undefined ? false : assertBoolean(MODULE, "contentSecurityPolicy.reportOnly", o.reportOnly);
  const value = buildCspValue(o.directives, useDefaults);
  return [reportOnly ? "Content-Security-Policy-Report-Only" : "Content-Security-Policy", value];
}

/** Validates all options up-front and returns the final header set. */
export function resolveHeaders(input: unknown): readonly HeaderEntry[] {
  const o = requireOptionsObject(MODULE, input);
  assertKnownKeys(MODULE, o, KNOWN_KEYS);

  const entries: HeaderEntry[] = [];

  const csp = resolveCsp(o.contentSecurityPolicy);
  if (csp !== undefined) entries.push(csp);

  const hsts = resolveHsts(o.strictTransportSecurity);
  if (hsts !== undefined) entries.push(hsts);

  const xcto =
    o.xContentTypeOptions === undefined ? true : assertBoolean(MODULE, "xContentTypeOptions", o.xContentTypeOptions);
  if (xcto) entries.push(["X-Content-Type-Options", "nosniff"]);

  const xfo = o.xFrameOptions === undefined ? DEFAULT_X_FRAME_OPTIONS : o.xFrameOptions;
  if (xfo !== false) entries.push(["X-Frame-Options", assertEnum(MODULE, "xFrameOptions", xfo, ["DENY", "SAMEORIGIN"])]);

  const rp = o.referrerPolicy === undefined ? DEFAULT_REFERRER_POLICY : o.referrerPolicy;
  if (rp !== false) entries.push(["Referrer-Policy", assertEnum(MODULE, "referrerPolicy", rp, REFERRER_POLICIES)]);

  const corp = o.crossOriginResourcePolicy;
  if (corp !== undefined && corp !== false) {
    entries.push([
      "Cross-Origin-Resource-Policy",
      assertEnum(MODULE, "crossOriginResourcePolicy", corp, ["same-origin", "same-site", "cross-origin"]),
    ]);
  }

  const coop = o.crossOriginOpenerPolicy;
  if (coop !== undefined && coop !== false) {
    entries.push([
      "Cross-Origin-Opener-Policy",
      assertEnum(MODULE, "crossOriginOpenerPolicy", coop, ["same-origin", "same-origin-allow-popups", "unsafe-none"]),
    ]);
  }

  return entries;
}

/** Internal factory shared by the standalone and unified APIs. */
export function createHeadersMiddleware(input: unknown): Middleware {
  const entries = resolveHeaders(input);
  return (_req, res, next) => {
    try {
      for (const [name, value] of entries) setHeaderIfAbsent(res, name, value);
    } catch (err) {
      next(err);
      return;
    }
    next();
  };
}

/** Standalone security-headers middleware. */
export function headers(options?: HeadersOptions): RequestHandler {
  return asExpressHandler(createHeadersMiddleware(options));
}

