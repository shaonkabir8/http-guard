import { normalizeOrigin, type OriginPolicy } from "./origin.js";
import { appendVary } from "../../utils/headers.js";
import { isToken } from "../../utils/validation.js";
import { toExpressRequest } from "../../core/compose.js";
import type { RequestLike, ResponseLike } from "../../core/types.js";

export interface CorsSettings {
  readonly policy: OriginPolicy;
  readonly credentials: boolean;
  readonly methods: readonly string[];
  readonly allowedHeaders: readonly string[] | undefined;
  readonly exposedHeaders: readonly string[];
  readonly maxAge: number | undefined;
  readonly optionsSuccessStatus: 200 | 204;
}

export interface CorsPlan {
  preflight: boolean;
  allowOrigin: string | undefined;
  allowCredentials: boolean;
  varyOrigin: boolean;
  varyRequestHeaders: boolean;
  exposeHeaders: string | undefined;
  allowMethods: string | undefined;
  allowHeaders: string | undefined;
  maxAge: string | undefined;
}

/** Echoes the requested headers only when every entry is a valid token. */
function reflectRequestHeaders(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const names = raw.split(",").map((n) => n.trim()).filter((n) => n.length > 0);
  if (names.length === 0 || !names.every(isToken)) return undefined;
  return names.join(", ");
}

/** Decides every CORS header for this request, without touching the response. */
export function planCors(settings: CorsSettings, req: RequestLike): CorsPlan {
  const rawOrigin = req.headers.origin;
  const requestMethod = req.headers["access-control-request-method"];
  const preflight = req.method === "OPTIONS" && rawOrigin !== undefined && requestMethod !== undefined;

  const plan: CorsPlan = {
    preflight,
    allowOrigin: undefined,
    allowCredentials: false,
    varyOrigin: false,
    varyRequestHeaders: false,
    exposeHeaders: undefined,
    allowMethods: undefined,
    allowHeaders: undefined,
    maxAge: undefined,
  };

  const policy = settings.policy;
  if (policy.kind === "any") {
    plan.allowOrigin = "*";
  } else if (policy.kind === "list" || policy.kind === "callback") {
    // The response differs by Origin, so caches must key on it even for denied requests.
    plan.varyOrigin = true;
    // Browsers send canonical serialised origins only. Anything that needs rewriting
    // (backslashes, uppercase, default ports) is treated as malformed rather than accepted.
    const canonical = typeof rawOrigin === "string" ? normalizeOrigin(rawOrigin) : undefined;
    const origin = canonical !== undefined && canonical === rawOrigin ? canonical : undefined;
    let allowed = false;
    if (origin !== undefined) {
      if (policy.kind === "list") allowed = policy.allowed.has(origin);
      else allowed = policy.test(origin, toExpressRequest(req));
    }
    if (origin !== undefined && allowed) plan.allowOrigin = origin;
  }

  if (preflight) {
    const requested = typeof requestMethod === "string" ? requestMethod.trim() : "";
    const methodAllowed = settings.methods.includes(requested);
    if (plan.allowOrigin !== undefined && methodAllowed) {
      plan.allowMethods = settings.methods.join(", ");
      if (settings.allowedHeaders !== undefined) {
        plan.allowHeaders = settings.allowedHeaders.join(", ");
      } else {
        const reflected = reflectRequestHeaders(req.headers["access-control-request-headers"]);
        if (reflected !== undefined) {
          plan.allowHeaders = reflected;
          plan.varyRequestHeaders = true;
        }
      }
      if (settings.maxAge !== undefined) plan.maxAge = String(settings.maxAge);
    } else {
      // Denied preflight: grant nothing, so the browser blocks the cross-origin request.
      plan.allowOrigin = undefined;
    }
  } else if (plan.allowOrigin !== undefined && settings.exposedHeaders.length > 0) {
    plan.exposeHeaders = settings.exposedHeaders.join(", ");
  }

  plan.allowCredentials = settings.credentials && plan.allowOrigin !== undefined;
  return plan;
}

export function applyCorsPlan(res: ResponseLike, plan: CorsPlan): void {
  if (plan.varyOrigin) appendVary(res, "Origin");
  if (plan.varyRequestHeaders) appendVary(res, "Access-Control-Request-Headers");
  if (plan.allowOrigin !== undefined) res.setHeader("Access-Control-Allow-Origin", plan.allowOrigin);
  if (plan.allowCredentials) res.setHeader("Access-Control-Allow-Credentials", "true");
  if (plan.exposeHeaders !== undefined) res.setHeader("Access-Control-Expose-Headers", plan.exposeHeaders);
  if (plan.allowMethods !== undefined) res.setHeader("Access-Control-Allow-Methods", plan.allowMethods);
  if (plan.allowHeaders !== undefined) res.setHeader("Access-Control-Allow-Headers", plan.allowHeaders);
  if (plan.maxAge !== undefined) res.setHeader("Access-Control-Max-Age", plan.maxAge);
}
