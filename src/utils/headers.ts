import type { ResponseLike } from "../core/types.js";

/** Sets a header only when the application has not already set it. */
export function setHeaderIfAbsent(res: ResponseLike, name: string, value: string): void {
  if (res.getHeader(name) === undefined) res.setHeader(name, value);
}

/** Adds a token to the Vary header without duplicating or discarding existing values. */
export function appendVary(res: ResponseLike, field: string): void {
  const raw = res.getHeader("Vary");
  let values: string[] = [];
  if (typeof raw === "string") values = raw.split(",");
  else if (Array.isArray(raw)) values = raw.flatMap((entry: unknown) => String(entry).split(","));

  const tokens = values.map((v) => v.trim()).filter((v) => v.length > 0);
  const lower = tokens.map((t) => t.toLowerCase());
  if (lower.includes("*") || lower.includes(field.toLowerCase())) return;
  res.setHeader("Vary", [...tokens, field].join(", "));
}
