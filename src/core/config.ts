import { fail, isPlainObject } from "../utils/validation.js";

export type ModuleToggle =
  | { readonly enabled: false }
  | { readonly enabled: true; readonly options: unknown };

/**
 * Resolves the `cors` / `headers` / `rateLimit` entry of secure():
 * undefined or true → enabled with documented defaults; false → disabled; object → custom options.
 */
export function resolveToggle(module: string, value: unknown): ModuleToggle {
  if (value === false) return { enabled: false };
  if (value === undefined || value === true) return { enabled: true, options: {} };
  if (isPlainObject(value)) return { enabled: true, options: value };
  return fail(module, "(module)", "must be true, false, or an options object");
}
