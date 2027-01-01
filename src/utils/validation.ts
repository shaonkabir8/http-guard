import { ConfigurationError } from "../core/errors.js";

const TOKEN = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/;
const MAX_LIST_LENGTH = 256;

export function fail(module: string, option: string, reason: string): never {
  throw new ConfigurationError(module, option, reason);
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value) as unknown;
  return proto === Object.prototype || proto === null;
}

export function requireOptionsObject(module: string, value: unknown): Record<string, unknown> {
  if (value === undefined) return {};
  if (!isPlainObject(value)) fail(module, "options", "must be a plain object");
  return value;
}

/** Rejects unknown keys so typos in configuration fail loudly instead of being ignored. */
export function assertKnownKeys(module: string, obj: Record<string, unknown>, allowed: readonly string[]): void {
  for (const key of Object.keys(obj)) {
    if (!allowed.includes(key)) fail(module, key, "unknown option");
  }
}

export function assertBoolean(module: string, option: string, value: unknown): boolean {
  if (typeof value !== "boolean") fail(module, option, "must be a boolean");
  return value;
}

export function assertIntegerInRange(
  module: string,
  option: string,
  value: unknown,
  min: number,
  max: number,
): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < min || value > max) {
    fail(module, option, `must be an integer between ${min} and ${max}`);
  }
  return value;
}

export function assertEnum<T extends string>(
  module: string,
  option: string,
  value: unknown,
  allowed: readonly T[],
): T {
  if (typeof value !== "string" || !(allowed as readonly string[]).includes(value)) {
    fail(module, option, `must be one of ${allowed.join(", ")}`);
  }
  return value as T;
}

export function isToken(value: string): boolean {
  return TOKEN.test(value);
}

/** Validates an array of RFC 9110 tokens (header names, methods). Case-insensitive duplicate detection. */
export function assertTokenList(
  module: string,
  option: string,
  value: unknown,
  allowEmpty = false,
): string[] {
  if (!Array.isArray(value)) fail(module, option, "must be an array of tokens");
  if (value.length === 0 && !allowEmpty) fail(module, option, "must not be empty");
  if (value.length > MAX_LIST_LENGTH) fail(module, option, `must contain at most ${MAX_LIST_LENGTH} entries`);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value as unknown[]) {
    if (typeof item !== "string" || !TOKEN.test(item)) {
      fail(module, option, `invalid token ${JSON.stringify(item)}`);
    }
    const key = item.toLowerCase();
    if (seen.has(key)) fail(module, option, `duplicate entry "${item}"`);
    seen.add(key);
    out.push(item);
  }
  return out;
}

export function assertFunction<T extends (...args: never[]) => unknown>(
  module: string,
  option: string,
  value: unknown,
): T {
  if (typeof value !== "function") fail(module, option, "must be a function");
  return value as T;
}
