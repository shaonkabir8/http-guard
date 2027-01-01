import type { Request } from "express";
import { fail } from "../../utils/validation.js";

const MODULE = "cors";
const MAX_ORIGIN_LENGTH = 2048;
const MAX_ORIGIN_LIST = 1000;
const FORBIDDEN = /[\u0000-\u0020\u007f]/;

/**
 * Returns the canonical origin (`scheme://host[:port]`) or undefined when the value is not a
 * bare http(s) origin. Paths, queries, fragments, credentials and the literal "null" are rejected.
 */
export function normalizeOrigin(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length === 0 || value.length > MAX_ORIGIN_LENGTH) return undefined;
  if (FORBIDDEN.test(value)) return undefined;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return undefined;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
  if (url.username !== "" || url.password !== "") return undefined;
  if (url.pathname !== "/" || url.search !== "" || url.hash !== "") return undefined;
  return url.origin;
}

export type OriginPolicy =
  | { readonly kind: "disabled" }
  | { readonly kind: "any" }
  | { readonly kind: "list"; readonly allowed: ReadonlySet<string> }
  | { readonly kind: "callback"; readonly test: (origin: string, req: Request) => boolean };

/** Validates the configured origin option and combines it with the credentials policy. */
export function resolveOriginPolicy(option: unknown, credentials: boolean): OriginPolicy {
  if (option === undefined || option === false) return { kind: "disabled" };

  if (option === true || option === "*") {
    if (credentials) {
      fail(MODULE, "origin", "wildcard origin cannot be combined with credentials: true");
    }
    return { kind: "any" };
  }

  if (typeof option === "string") {
    const origin = normalizeOrigin(option);
    if (origin === undefined) {
      fail(MODULE, "origin", `"${option}" is not a valid origin (expected scheme://host[:port])`);
    }
    return { kind: "list", allowed: new Set([origin]) };
  }

  if (Array.isArray(option)) {
    if (option.length === 0) fail(MODULE, "origin", "origin list must not be empty");
    if (option.length > MAX_ORIGIN_LIST) fail(MODULE, "origin", `origin list exceeds ${MAX_ORIGIN_LIST} entries`);
    const allowed = new Set<string>();
    for (const entry of option as unknown[]) {
      if (typeof entry !== "string") fail(MODULE, "origin", "list entries must be strings");
      if (entry === "*") fail(MODULE, "origin", 'wildcard "*" is only valid as the single string value');
      const origin = normalizeOrigin(entry);
      if (origin === undefined) fail(MODULE, "origin", `"${entry}" is not a valid origin`);
      if (allowed.has(origin)) fail(MODULE, "origin", `duplicate origin "${origin}"`);
      allowed.add(origin);
    }
    return { kind: "list", allowed };
  }

  if (typeof option === "function") {
    const fn = option as (origin: string, req: Request) => unknown;
    return {
      kind: "callback",
      test: (origin, req) => {
        const result = fn(origin, req);
        if (typeof result !== "boolean") {
          throw new TypeError("[http-guard] cors: origin callback must return a boolean");
        }
        return result;
      },
    };
  }

  return fail(MODULE, "origin", "must be a boolean, string, string array, or function");
}
