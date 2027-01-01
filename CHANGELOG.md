# Changelog

All notable changes to this project are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and
the project adheres to [Semantic Versioning](https://semver.org/).

## [1.0.0] - 2027-01-01

### Added
- `secure()` unified middleware combining security headers, CORS and rate limiting, with per-module
  disabling via `false` and documented safe defaults for an empty configuration.
- `cors()` standalone middleware: explicit origin allowlists, validated string/array/boolean/callback
  origin policies, credentials, methods, allowed and exposed headers, preflight handling, `maxAge`,
  `optionsSuccessStatus`, and correct `Vary: Origin` behaviour.
- `headers()` standalone middleware: `Content-Security-Policy` (with custom directives and report-only
  mode), opt-in `Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`,
  `Referrer-Policy`, `Cross-Origin-Resource-Policy` and `Cross-Origin-Opener-Policy`. Application-set
  headers are preserved. `X-XSS-Protection` is intentionally not emitted.
- `rateLimit()` standalone middleware: fixed-window limiter with a bounded, process-local memory store,
  monotonic clock, custom key generator, skip callback, standard and legacy response headers,
  `Retry-After`, configurable message and status code.
- `ConfigurationError` and `InvalidClientKeyError` exports.
- Runtime validation of all options, rejecting unknown keys, malformed origins, wildcard/credential
  conflicts, CSP injection attempts and out-of-range numeric values.
- ESM and CommonJS builds with TypeScript declarations. Zero runtime dependencies. Express 4 and
  Express 5 are supported as optional peer dependencies.

### Security
- Wildcard origin cannot be combined with credentials; this is enforced at construction time.
- Request `Origin` values must already be in canonical serialised form to be trusted.
- Client addresses come from Express `req.ip`; `X-Forwarded-For` is never read directly.
- Rate-limit memory is bounded by `maxKeys`, and the counter saturates at `limit + 1`.
- CSP sources and directive names are validated to prevent header injection.

### Known limitations
- Rate limiting is process-local. It is not suitable for globally coordinated limits across instances.
- CORS is not an authentication or authorisation mechanism.
- HSTS must only be enabled for deployments served exclusively over HTTPS.
- The default CSP is a baseline and must be tailored to the target application.
