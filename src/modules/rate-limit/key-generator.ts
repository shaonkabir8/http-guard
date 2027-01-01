import { InvalidClientKeyError } from "../../core/errors.js";
import type { RequestLike } from "../../core/types.js";
import { getClientAddress } from "../../utils/ip.js";

export const MAX_KEY_LENGTH = 512;

export function defaultKey(req: RequestLike): string {
  return getClientAddress(req) ?? "unknown";
}

/** Rejects keys that are not bounded printable strings, so the store cannot be abused via keys. */
export function assertValidKey(key: unknown): string {
  if (typeof key !== "string") throw new InvalidClientKeyError("must be a string");
  if (key.length === 0) throw new InvalidClientKeyError("must not be empty");
  if (key.length > MAX_KEY_LENGTH) throw new InvalidClientKeyError(`must be at most ${MAX_KEY_LENGTH} characters`);
  if (/[\u0000-\u001f\u007f]/.test(key)) throw new InvalidClientKeyError("must not contain control characters");
  return key;
}
