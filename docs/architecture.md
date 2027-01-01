# Architecture

## Layers

```
src/index.ts            public exports
src/secure.ts           unified secure() composition
src/core/               shared types, errors, composition, defaults, toggle resolution
src/modules/cors/       origin policy, preflight planning, CORS middleware
src/modules/headers/    option resolution, CSP serialisation, header middleware
src/modules/rate-limit/ limiter, bounded memory store, key handling
src/utils/              validation, header helpers, client address
```

Each module exposes one internal factory (`createCorsMiddleware`, `createHeadersMiddleware`,
`createRateLimitMiddleware`) that returns a framework-neutral middleware. The public `cors()`,
`headers()` and `rateLimit()` wrap that factory with `asExpressHandler`, and `secure()` composes the
same factories. Standalone and unified APIs therefore share one implementation.

## Runtime and Express

The runtime never imports Express. Internal middleware works on structural `RequestLike` and
`ResponseLike` types that Express objects satisfy. The Express `RequestHandler` type is applied in
exactly one place (`asExpressHandler`), and only at compile time for declarations.

## Request pipeline

```
request → headers → cors → rateLimit → application
```

Security headers run first so that preflight responses and rate-limit rejections carry them.
This is a deliberate ordering decision: the headers module only sets headers and never ends the
response, so it cannot change CORS or rate-limit outcomes.

Each middleware calls `next()` exactly once. Synchronous throws are converted to `next(err)`.
A second `next()` call raises an error rather than silently continuing.

## Configuration lifecycle

All options are validated when the factory is called, so misconfiguration fails at application
startup. Unknown keys are rejected. The resolved settings are immutable for the life of the process.
