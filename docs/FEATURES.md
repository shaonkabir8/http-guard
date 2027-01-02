# HTTP Guard --- Features & Capabilities

**Package:** `http-guard`\
**Category:** HTTP Security & Performance Middleware Toolkit\
**Framework:** Express.js\
**Runtime:** Node.js \>=20\
**Language:** TypeScript\
**Architecture:** Modular · Zero Production Dependencies

------------------------------------------------------------------------

## 1. Overview

HTTP Guard provides configurable HTTP security, browser protection,
network resource controls, and performance optimization for Express.js
applications.

Its features are organized into three primary modules:

1.  Protection Core
2.  Browser & Network Defense
3.  SEO Integration

The package aims to reduce common web application attack surfaces while
maintaining predictable behavior, low runtime overhead, and
compatibility with existing Express applications.

## 2. Protection Core

### 2.1 CORS Protection

-   Configurable origin allowlist and multiple allowed origins.
-   Dynamic origin validation.
-   HTTP method restrictions and allowed request headers.
-   Exposed response headers and credential support.
-   Preflight request handling and configurable cache duration.
-   Reject invalid origin configurations.
-   Prevent wildcard origin with credentials and unsafe origin
    reflection.

``` ts
cors({
  origin: ['https://example.com'],
  credentials: true,
  methods: ['GET', 'POST'],
});
```

### 2.2 Security Headers

-   Content-Security-Policy.
-   Strict-Transport-Security.
-   X-Content-Type-Options.
-   X-Frame-Options.
-   Referrer-Policy.
-   Cross-Origin-Resource-Policy.
-   Cross-Origin-Opener-Policy.
-   Cross-Origin-Embedder-Policy.
-   Configurable policies and production presets.

Avoid obsolete `X-XSS-Protection`. HSTS must respect HTTPS deployment
requirements. CSP must be configurable and must not silently break
application functionality.

### 2.3 Rate Limiting

-   Fixed-window rate limiting.
-   Configurable request limits and time windows.
-   Per-client identification and custom key generation.
-   Bounded in-memory storage and maximum key limits.
-   Predictable key eviction.
-   Standard rate-limit response headers.
-   Configurable rejection responses and excluded routes.

**Limitation:** Process-local by default; not distributed. Forwarded
client IP must not be trusted without correct proxy configuration.

### 2.4 Request Validation

-   Request body size limits.
-   Content-Type validation.
-   Maximum object nesting depth and key count.
-   Maximum array length.
-   Configurable string-length limits.
-   Malformed request handling.
-   HTTP method restrictions.
-   Suspicious request detection.

### 2.5 XSS Defense

-   Script injection detection.
-   Dangerous HTML pattern detection.
-   Event-handler injection detection.
-   Suspicious URL scheme detection.
-   Configurable body, query, and route-parameter inspection.
-   Monitor and blocking modes.
-   Configurable exceptions and security event reporting.

**Security requirements:** Regex filtering is not complete XSS
prevention. Do not arbitrarily mutate JSON payloads. Use established
HTML sanitization integrations when sanitization is required. Output
encoding remains the responsibility of the appropriate rendering
context. CSP complements, but does not replace, safe output handling.

### 2.6 Injection Defense

**SQL injection** - Suspicious SQL syntax detection. - Configurable
pattern inspection. - Suspicious query parameter detection. - Security
event reporting.

**NoSQL injection** - Dangerous operator detection. - Unexpected
object-valued query detection. - Prototype-related input checks. -
Configurable nested-object inspection.

**Command injection** - Suspicious shell metacharacter detection. -
Command-like payload detection. - Configurable input inspection.

**General** - Encoded payload inspection. - Malformed input detection. -
Configurable monitor and blocking modes.

**Limitation:** HTTP middleware cannot guarantee SQL, NoSQL, or command
injection prevention. Safe database APIs, parameterized queries, and
secure process execution remain mandatory.

### 2.7 Path Traversal Protection

-   Relative path traversal detection.
-   Encoded and double-encoded traversal detection.
-   Safe path normalization.
-   Configurable rejection policy.
-   Suspicious path reporting.

### 2.8 Prototype Pollution Protection

-   Dangerous property detection.
-   Suspicious object-key inspection.
-   Configurable nested-object validation.
-   Safe object handling.
-   Malformed object rejection.

### 2.9 HTTP Parameter Pollution Protection

-   Duplicate query parameter detection.
-   Configurable duplicate-parameter policies.
-   Configurable allowlists.
-   Suspicious parameter reporting.
-   Route-specific configuration.

### 2.10 Host Header Protection

-   Trusted-host allowlist.
-   Invalid Host rejection.
-   Configurable host validation.
-   Forwarded-host policy.
-   Reverse-proxy compatibility guidance.

## 3. Browser & Network Defense

### 3.1 CSRF Protection

-   Configurable CSRF policies.
-   Origin verification.
-   Referer verification where appropriate.
-   Token-based protection.
-   State-changing request protection.
-   Safe-method exclusions.
-   Configurable exceptions.
-   Secure cookie integration.

CORS is not a replacement for CSRF protection.

### 3.2 Cookie Security

-   Secure, HttpOnly, and SameSite configuration.
-   Cookie domain and path configuration.
-   Max-Age configuration.
-   Configurable cookie policies.

Existing application cookies must not be silently modified.

### 3.3 Browser Security Policies

-   Strict CSP configuration.
-   CSP nonce/hash support.
-   Referrer protection.
-   Frame embedding restrictions.
-   Cross-origin resource restrictions.
-   Cross-origin opener and embedder policies.
-   Sensitive response exposure reduction.

DevTools cannot be disabled or secured by HTTP middleware. This feature
protects application data and browser-facing response policies instead.

### 3.4 Request Size Protection

-   Maximum request body size.
-   Configurable payload limits.
-   Oversized request rejection.
-   Content-Type restrictions.
-   Malformed payload handling.
-   Configurable rejection status and response.

### 3.5 Request Timeout Protection

-   Configurable request timeout.
-   Slow-request protection.
-   Request lifecycle cleanup.
-   Disconnect handling.
-   Configurable timeout responses.

Timeout controls must not interfere with valid long-running operations
unless explicitly configured.

### 3.6 Concurrency Protection

-   Maximum concurrent request limits.
-   Configurable concurrency thresholds.
-   Route-level limits.
-   Resource cleanup.
-   Safe release after request completion.
-   Disconnect-aware cleanup.

### 3.7 Cache Control

-   Configurable Cache-Control headers.
-   Public and private cache policies.
-   No-store policies.
-   Route-specific cache rules.
-   Sensitive response cache protection.

### 3.8 ETag Integration

-   ETag compatibility.
-   Conditional request support.
-   If-None-Match handling.
-   Cache validation.
-   Configurable response behavior.

Existing Express ETag behavior must be respected.

### 3.9 Compression Integration

-   Response compression integration.
-   Configurable content-type policies.
-   Compression threshold configuration.
-   Compression exclusions.
-   Compatibility with existing compression middleware.

Compression must not introduce a mandatory runtime dependency.

### 3.10 Network Response Optimization

-   Unnecessary response-header reduction.
-   Configurable response metadata.
-   Efficient middleware composition.
-   Reduced redundant request inspection.
-   Cache-aware response handling.

## 4. SEO Integration

### 4.1 Robots Directives

-   Index/noindex configuration.
-   Follow/nofollow configuration.
-   Route-specific robots policies.
-   Configurable crawler directives.

### 4.2 X-Robots-Tag

-   HTTP-level crawler instructions.
-   Configurable indexing restrictions.
-   Route-specific response headers.
-   Protection for non-public routes.

### 4.3 Canonical Origin

-   Configurable canonical origin.
-   Trusted canonical host configuration.
-   Route-level exclusions.
-   Safe absolute-origin configuration.

Canonical origin configuration must not blindly trust Host or
forwarded-host headers.

### 4.4 Crawler Access Policies

-   Configurable crawler access rules.
-   Public/private route policies.
-   Search-engine-friendly response configuration.
-   Explicit exclusion of sensitive endpoints.

SEO functionality must not automatically expose private resources.

## 5. Security Event Reporting

Structured and configurable HTTP security events:

-   Event categories and severity classification.
-   Request method and path information.
-   Timestamp information.
-   Configurable event callbacks.
-   Sensitive-data redaction.

Events must never contain passwords, authentication tokens, session
secrets, private keys, or unrestricted raw request bodies. Event
reporting must not unnecessarily block request processing.

## 6. Unified Security Middleware

HTTP Guard must provide a unified middleware interface.

``` ts
import { secure } from '@shaonkabir8/http-guard';

app.use(
  secure({
    cors: {},
    headers: {},
    rateLimit: {},
    request: {},
    attack: {},
    browser: {},
    network: {},
  }),
);
```

These are proposed configuration groups, not permission to expose
incomplete functionality as a public API.

Requirements:

-   Compose existing middleware implementations.
-   Preserve standalone middleware behavior.
-   Support explicit module configuration.
-   Maintain predictable execution order.
-   Avoid duplicated inspection.
-   Provide consistent error handling.
-   Ensure security headers are present on applicable rejection
    responses.

## 7. Security Modes

Relevant protection modules may support:

  Mode       Behavior
  ---------- ---------------------------------------------------
  Monitor    Detect and report without blocking by that module
  Balanced   Block clearly malicious input
  Strict     Enforce restrictive configured policies

Modes must have predictable behavior, explicit exceptions, and no hidden
policy changes. Strict mode does not guarantee detection of every
attack.

## 8. Performance Requirements

-   Minimal request-processing overhead.
-   Bounded memory usage.
-   Efficient input inspection.
-   No unnecessary synchronous operations.
-   No uncontrolled recursion.
-   No memory leaks.
-   Deterministic middleware execution.
-   Efficient response handling.

Measure performance against an unprotected Express baseline. Do not
publish benchmark numbers without reproducible evidence.

## 9. Compatibility

Supported targets:

-   Node.js 20+.
-   Express 4.x and 5.x.
-   TypeScript consumers.
-   ESM consumers.
-   CommonJS consumers.

Existing v1 public APIs must remain supported:

-   `secure()`
-   `cors()`
-   `headers()`
-   `rateLimit()`

Breaking changes require an explicitly authorized major-version
migration and migration documentation.

## 10. Explicit Non-Features

HTTP Guard does not provide:

-   General-purpose cryptographic utilities.
-   Encryption/decryption SDK.
-   Password hashing library.
-   Token generation framework.
-   Key management.
-   Authentication or authorization framework.
-   Distributed rate-limiting infrastructure.
-   Full web application firewall replacement.
-   Browser DevTools control.
-   General-purpose developer utilities.
-   Automatic SEO ranking guarantees.
-   Universal SQL, XSS, or injection prevention.

## 11. Feature Implementation Status

All new capabilities below are planned until implementation and
verification evidence exists.

  Feature group          Target phase
  ---------------------- ---------------------
  Existing CORS          Existing foundation
  Security Headers       Existing foundation
  Rate Limiting          Existing foundation
  Request Validation     N8
  XSS Defense            N9
  Injection Defense      N9
  Path Traversal         N9
  Prototype Pollution    N9
  Parameter Pollution    N9
  CSRF                   N10
  Cookie Security        N10
  Browser Security       N10
  Network Protection     N8--N11
  Performance            N11
  SEO Integration        N12
  Security Audit         N13
  Release Verification   N14

## 12. Definition of Feature Completion

A feature is complete only when:

1.  Its public API is implemented.
2.  Its configuration is typed.
3.  Secure defaults are documented.
4.  Unit tests pass.
5.  Integration tests pass.
6.  Adversarial tests pass where applicable.
7.  False-positive behavior is reviewed.
8.  Performance impact is measured where relevant.
9.  Documentation is complete.
10. Its implementation has been verified in the actual package build.

A planned feature must never be advertised as implemented.

------------------------------------------------------------------------

## Final Product Statement

HTTP Guard is a modular HTTP Security & Performance Middleware Toolkit
for Express.js.

Its purpose is to protect HTTP application boundaries, reduce common web
attack surfaces, enforce browser security policies, control resource
consumption, and provide configurable HTTP-level SEO integration.

**Security without theatre. Performance without unnecessary complexity.
Protection backed by evidence.**
