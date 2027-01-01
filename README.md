# @shaonkabir8/http-guard

Zero-dependency, modular HTTP security middleware for Express.js. It combines CORS protection,
security headers and in-memory rate limiting behind one function, or lets you use each module on its
own.

## Features

- **CORS** with strict origin validation, credential safety and preflight handling.
- **Security headers** for CSP, HSTS (opt-in), `X-Content-Type-Options`, `X-Frame-Options`,
  `Referrer-Policy`, and cross-origin isolation headers.
- **Fixed-window rate limiting** with a bounded memory store and standard response headers.
- **Unified `secure()`** and independent `cors()`, `headers()`, `rateLimit()` middleware.
- **Strict runtime validation** of every option, including JavaScript callers.
- **Zero runtime dependencies.** Express is an optional peer.
- **ESM and CommonJS** builds with TypeScript declarations.

## Requirements

- Node.js 20 or newer.
- Express 4.18+ or Express 5 (optional peer dependency).
- For TypeScript projects, `@types/express` matching your Express major version.

## Installation

```bash
pnpm add @shaonkabir8/http-guard
# or
npm install @shaonkabir8/http-guard
```

## Quick start

```ts
import express from "express";
import { secure } from "@shaonkabir8/http-guard";

const app = express();
app.use(secure());
app.get("/", (_req, res) => res.send("hello"));
app.listen(3000);
```

An empty `secure()` call activates the safe defaults: security headers and a rate limit of 100
requests per 60 seconds per client. CORS stays off until you configure origins.

## Unified API

```ts
import { secure } from "@shaonkabir8/http-guard";

app.use(
  secure({
    cors: {
      origin: ["https://example.com"],
      credentials: true,
      methods: ["GET", "POST", "PUT", "DELETE"],
    },
    headers: {
      contentSecurityPolicy: true,
      referrerPolicy: "strict-origin-when-cross-origin",
    },
    rateLimit: { windowMs: 60_000, limit: 100 },
  }),
);
```

Pass `false` to disable any module, for example `secure({ rateLimit: false })`.

Execution order is security headers, then CORS, then rate limiting, then your routes. Headers run
first so preflight responses and rate-limit rejections also carry them.

## Standalone API

```ts
import { cors, headers, rateLimit } from "@shaonkabir8/http-guard";

app.use(cors({ origin: "https://example.com" }));
app.use(headers());
app.use(rateLimit({ windowMs: 60_000, limit: 100 }));
```

Each standalone middleware is independent and uses the same implementation as `secure()`.

## Option reference

See [docs/configuration.md](docs/configuration.md) for every option, type and default.

## Secure configuration examples

**Public read-only API with any origin and no cookies:**

```ts
cors({ origin: true, methods: ["GET", "HEAD"], maxAge: 600 });
```

**Web app with a single trusted frontend and cookie auth:**

```ts
secure({
  cors: { origin: "https://app.example.com", credentials: true },
  headers: { contentSecurityPolicy: true, strictTransportSecurity: { maxAge: 31536000, includeSubDomains: true } },
});
```

**Dynamic allowlist checked against your own data:**

```ts
cors({
  origin: (origin) => tenantDomains.has(origin),
  credentials: true,
});
```

## CORS

CORS is a browser mechanism that relaxes the same-origin policy. Configure the narrowest origin list
that works. A wildcard origin cannot be combined with credentials, and this is enforced when the
middleware is created. Requests without an `Origin` header pass through unchanged. Preflight
requests from disallowed origins receive no allow headers. Responses vary by `Origin`, so
`Vary: Origin` is added whenever the policy depends on it.

CORS does not authenticate users. Any server can still send requests directly. Enforce
authorisation in your application.

## Security headers

- `X-Content-Type-Options: nosniff` is on by default.
- `X-Frame-Options: SAMEORIGIN` is on by default. Use `"DENY"` if the app is never framed.
- `Referrer-Policy: strict-origin-when-cross-origin` is on by default.
- `Content-Security-Policy` is off by default. `true` applies a conservative baseline that most apps
  need to adjust. Inline scripts require an explicit policy.
- `Strict-Transport-Security` is off by default. Enable it only for HTTPS-only deployments.
- `Cross-Origin-Resource-Policy` and `Cross-Origin-Opener-Policy` are off by default.
- Headers your application has already set are preserved.
- `X-XSS-Protection` is intentionally not emitted because it is deprecated and can introduce
  vulnerabilities in older browsers.

## Rate limiting

The limiter is a fixed-window counter keyed per client. A window starts at a client's first request
and ends `windowMs` later; it is not extended by later requests. Requests beyond `limit` within a
window are rejected with `429` (configurable) and a `Retry-After` header. The counter saturates at
`limit + 1`, so it stays a small bounded value however much traffic arrives.

The default key is Express `req.ip`. Set `app.set("trust proxy", ...)` correctly if the app runs
behind a proxy or load balancer. The middleware does not read `X-Forwarded-For` directly.

The default store is **process-local**. Each instance keeps its own counters, so a client that
spreads requests across N instances can send up to N times the limit. Use an external store at the
edge or in a shared service when you need global limits. Distributed rate limiting is out of scope
for v1.0.0.

## Reverse proxy considerations

- Set `trust proxy` to the exact number of hops, or to the trusted proxy addresses. Trusting all
  proxies lets clients choose their own rate-limit key.
- HSTS should be terminated at a point where TLS is guaranteed.
- CSP and CORS decisions rely on the scheme and host the browser sees, so keep them consistent across
  the proxy.

## Error handling

Configuration errors are thrown synchronously when a factory is called, so they surface at startup:

```ts
import { ConfigurationError } from "@shaonkabir8/http-guard";

try {
  secure({ cors: { origin: true, credentials: true } });
} catch (err) {
  if (err instanceof ConfigurationError) console.error(err.module, err.option, err.message);
}
```

Runtime failures, such as a throwing origin callback or an invalid rate-limit key, are passed to
Express through `next(err)`. Express's default error handler or your own handler then runs.
`InvalidClientKeyError` is exported for this case.

## TypeScript

Option types are exported and `satisfies` checks work:

```ts
import type { CorsOptions, HeadersOptions, RateLimitOptions, SecureOptions } from "@shaonkabir8/http-guard";

const corsOptions = { origin: ["https://example.com"] } satisfies CorsOptions;
```

Callback types use Express's `Request`, so `@types/express` must be installed in TypeScript projects.

## Express 4 and 5 compatibility

The test suite runs real HTTP integration tests against Express 5 and Express 4.22. The middleware
relies only on the Node `http` response API, so it does not depend on Express-specific response
methods.

## Limitations

- **No authentication or authorisation.** Use your application's auth layer.
- **CORS is not a complete security boundary.** It only governs which browser origins can read
  responses.
- **Rate limiting uses process-local memory.** No distributed rate limiting in v1.0.0.
- **HSTS requires HTTPS.** Enabling it over plain HTTP can lock clients out.
- **CSP must be configured for the target application.** The baseline will block inline scripts and
  third-party assets that the app relies on.
- **Origin callbacks are synchronous.** Async lookups must be cached ahead of time.

## Development

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, tests and commit conventions, and
[docs/architecture.md](docs/architecture.md) for internal design.

## License

MIT. See [LICENSE](LICENSE).
