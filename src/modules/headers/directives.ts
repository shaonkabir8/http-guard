import { fail, isPlainObject } from "../../utils/validation.js";

const MODULE = "headers";
const DIRECTIVE_NAME = /^[a-z][a-z0-9-]*$/;
const SOURCE_TOKEN = /^[\x21-\x7e]+$/;
const MAX_SOURCES = 100;

/** Conservative baseline. Applications with inline scripts or third-party assets must override it. */
export const DEFAULT_CSP: ReadonlyArray<readonly [string, readonly string[]]> = [
  ["default-src", ["'self'"]],
  ["base-uri", ["'self'"]],
  ["font-src", ["'self'", "https:", "data:"]],
  ["form-action", ["'self'"]],
  ["frame-ancestors", ["'self'"]],
  ["img-src", ["'self'", "data:"]],
  ["object-src", ["'none'"]],
  ["script-src", ["'self'"]],
  ["script-src-attr", ["'none'"]],
  ["style-src", ["'self'", "https:", "'unsafe-inline'"]],
];

export function normalizeDirectiveName(raw: string): string {
  const name = raw.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
  if (!DIRECTIVE_NAME.test(name)) fail(MODULE, `directive "${raw}"`, "not a valid CSP directive name");
  return name;
}

function validateSources(name: string, values: unknown): string[] {
  if (!Array.isArray(values)) fail(MODULE, name, "directive value must be an array of sources");
  if (values.length > MAX_SOURCES) fail(MODULE, name, `more than ${MAX_SOURCES} sources`);
  const out: string[] = [];
  for (const source of values as unknown[]) {
    // Reject separators and whitespace so a source can never inject an extra directive or header.
    if (
      typeof source !== "string" ||
      !SOURCE_TOKEN.test(source) ||
      source.includes(";") ||
      source.includes(",")
    ) {
      fail(MODULE, name, `invalid source expression ${JSON.stringify(source)}`);
    }
    out.push(source);
  }
  return out;
}

/** Builds a serialised CSP value from defaults plus validated custom directives. */
export function buildCspValue(directives: unknown, useDefaults: boolean): string {
  const map = new Map<string, readonly string[]>();
  if (useDefaults) {
    for (const [name, sources] of DEFAULT_CSP) map.set(name, sources);
  }

  if (directives !== undefined) {
    if (!isPlainObject(directives)) fail(MODULE, "directives", "must be a plain object");
    const seen = new Set<string>();
    for (const [raw, values] of Object.entries(directives)) {
      const name = normalizeDirectiveName(raw);
      if (seen.has(name)) fail(MODULE, "directives", `duplicate directive "${name}"`);
      seen.add(name);
      map.set(name, validateSources(name, values));
    }
  }

  if (map.size === 0) fail(MODULE, "directives", "policy has no directives");
  return [...map]
    .map(([name, sources]) => (sources.length === 0 ? name : `${name} ${sources.join(" ")}`))
    .join("; ");
}
