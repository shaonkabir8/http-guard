# BLUEPRINT.md --- HTTP Guard

> Modular HTTP Security & Performance Middleware Toolkit for Express.js

## 1. Product Vision

HTTP Guard is a modular, production-oriented HTTP security and
performance middleware toolkit for Express.js applications.

Its purpose is to reduce common HTTP-layer attack surfaces, establish
safer browser and network defaults, and provide configurable SEO-related
response policies without pretending to replace application-level
security controls.

### Core principles

-   Secure by default, configurable when necessary.
-   Express.js only.
-   Preserve existing public APIs and backward compatibility.
-   TypeScript-first with ESM and CommonJS support.
-   Node.js 20 or newer.
-   Zero production dependencies as a design target.
-   No silent behavior changes.
-   Security behavior must be documented, testable, and evidence-based.
-   Prefer safe defaults, explicit opt-outs, and predictable failure
    behavior.

## 2. Supported Stack

  Area                      Decision
  ------------------------- ------------------------
  Runtime                   Node.js \>=20
  Framework                 Express.js 4 and 5
  Language                  TypeScript
  Module formats            ESM and CommonJS
  Package manager           pnpm
  Build                     tsup
  Tests                     Vitest
  CI                        GitHub Actions
  Production dependencies   Zero-dependency target

Express should remain an optional peer dependency where package
architecture permits.

## 3. Product Architecture

HTTP Guard is divided into three modules.

### Module 01 --- Protection Core

The primary HTTP request protection layer.

#### Existing capabilities to preserve

-   `secure()`
-   `cors()`
-   `headers()`
-   `rateLimit()`

Existing signatures and behavior must remain compatible unless a
major-version change is explicitly approved.

#### Planned capabilities

-   Request validation and configurable request policies.
-   XSS threat-pattern detection and defense-in-depth controls.
-   SQL/NoSQL injection indicator detection.
-   Command-injection indicator detection.
-   Path traversal detection.
-   Prototype-pollution protection.
-   HTTP parameter pollution controls.
-   Host-header validation.
-   HTTP method allow/deny policies.
-   Suspicious request detection.
-   Configurable security event reporting.

**Security boundary:** detection middleware is not a universal
sanitizer. It cannot guarantee that arbitrary application input is safe.
Database parameterization, safe query construction, context-aware output
encoding, and safe process execution remain application
responsibilities.

### Module 02 --- Browser & Network Defense

Protect browser-facing responses and control HTTP resource usage.

#### Browser security

-   CSRF protection.
-   Secure cookie policy guidance/configuration.
-   Origin and Referer validation where appropriate.
-   Content Security Policy (CSP).
-   Referrer-Policy.
-   Cross-Origin-Resource-Policy (CORP).
-   Cross-Origin-Opener-Policy (COOP).
-   Cross-Origin-Embedder-Policy (COEP).
-   Production error-response sanitization.

#### Network and resource protection

-   Request body size limits.
-   Request timeout policies.
-   Concurrency controls.
-   Cache-Control policies.
-   ETag integration.
-   Compression integration or documented integration hooks.
-   Response-header optimization.
-   Safe handling of oversized or malformed requests.

**Browser limitation:** server middleware cannot disable or secure a
user's browser DevTools console. It can reduce information exposure
through safe error responses, restrictive CSP, secure cookie settings,
and appropriate production asset/source-map policies.

### Module 03 --- SEO Integration

Provide configurable HTTP-level SEO policies.

-   `X-Robots-Tag` configuration.
-   Robots directives and crawler access policy support.
-   Canonical origin configuration for supported response integrations.
-   Configurable cache policies for crawlable public resources.
-   Explicit policies for private, authenticated, or non-indexable
    routes.

SEO behavior must not expose private content, inject arbitrary HTML, or
promise search-ranking improvements. HTML metadata generation belongs to
the application or its rendering layer.

## 4. Explicitly Out of Scope

HTTP Guard is not intended to become:

-   A general-purpose cryptography or encryption SDK.
-   A password-hashing, token-generation, HMAC, or key-management
    library.
-   An authentication or authorization framework.
-   A distributed rate-limiting platform.
-   A full Web Application Firewall replacement.
-   A tool for controlling browser DevTools.
-   A universal SQL, XSS, or injection prevention solution.
-   A general-purpose developer utilities package.
-   An SEO ranking or indexing guarantee.

## 5. API Design and Compatibility

### Existing public APIs

The following APIs are compatibility-sensitive:

``` ts
secure()
cors()
headers()
rateLimit()
```

Rules:

1.  Do not remove or silently redefine existing APIs.
2.  Add new options with safe defaults.
3.  Validate configuration and provide actionable errors.
4.  Keep TypeScript declarations aligned with runtime behavior.
5.  Document defaults, limitations, and migration implications.
6.  Use a major version for intentional breaking changes only.

### Candidate future APIs

These names are architectural proposals, not approved public APIs until
implemented and tested:

``` ts
requestGuard()
xssGuard()
injectionGuard()
csrfGuard()
browserGuard()
networkGuard()
performanceGuard()
seoGuard()
```

A unified `secure()` configuration may expose grouped options in the
future. Its exact schema must be derived from the implemented modules
and must not be invented ahead of the code.

## 6. Security Engineering Requirements

### XSS defense

-   Detect suspicious request patterns where useful.
-   Never claim that regex-based detection prevents all XSS.
-   Do not silently mutate arbitrary user input.
-   Document context-aware output encoding requirements.
-   Support CSP as defense in depth.
-   Test encoded, malformed, nested, and evasive input cases.

### Injection defense

-   Detect configurable SQL, NoSQL, and command-injection indicators.
-   Avoid treating every suspicious substring as a confirmed attack.
-   Provide monitor and enforcement behavior where appropriate.
-   Minimize false positives and document tuning.
-   Never imply that middleware replaces parameterized queries or safe
    command APIs.

### Request and protocol hardening

-   Validate request shape and configurable content types.
-   Enforce body-size and resource limits.
-   Detect path traversal and suspicious parameter patterns.
-   Guard against prototype-pollution payloads.
-   Validate host/origin according to explicit configuration.
-   Restrict HTTP methods when configured.
-   Handle malformed requests predictably.

### Rate limiting

-   Preserve existing behavior and API compatibility.
-   Define key-generation and proxy-trust behavior clearly.
-   Document that in-memory limits are process-local and not
    distributed.
-   Avoid trusting forwarded IP headers unless proxy trust is configured
    correctly.

### Security event reporting

-   Provide structured, non-sensitive event information.
-   Never log passwords, tokens, cookies, authorization headers, or
    secret payloads.
-   Make reporting optional and avoid allowing reporting failures to
    crash request handling.
-   Document event types and enforcement outcomes.

## 7. Browser & Network Engineering Requirements

-   Make security headers configurable and avoid contradictory policies.
-   Provide secure cookie recommendations without rewriting application
    authentication.
-   Ensure CSRF protection is compatible with the application's chosen
    token strategy.
-   Define timeout and concurrency behavior precisely.
-   Return suitable HTTP status codes for rejected requests.
-   Avoid buffering entire large request bodies unnecessarily.
-   Ensure compression and caching integrations do not weaken security.
-   Do not cache private or personalized responses by default.
-   Sanitize production error responses without hiding useful
    server-side diagnostics.

## 8. SEO Engineering Requirements

-   Make crawler policies opt-in or explicitly configurable.
-   Support route-level exclusions for private and sensitive resources.
-   Provide clear `X-Robots-Tag` behavior.
-   Avoid accidental indexing of authenticated endpoints.
-   Do not assume that HTTP headers alone create canonical HTML
    metadata.
-   Document the distinction between crawler directives and guaranteed
    crawler behavior.

## 9. Operating Modes

Potential operating modes:

  -----------------------------------------------------------------------
  Mode                                Intended behavior
  ----------------------------------- -----------------------------------
  `monitor`                           Report detected concerns without
                                      blocking, where supported

  `balanced`                          Apply practical protections with
                                      conservative compatibility

  `strict`                            Enforce stricter policies that may
                                      require application tuning
  -----------------------------------------------------------------------

These modes must be implemented only where semantics can be defined
consistently. Each module must document its defaults and exceptions. A
mode must never imply protection that the implementation does not
provide.

## 10. Proposed Project Structure

``` text
http-guard/
├── src/
│   ├── index.ts
│   ├── secure.ts
│   ├── core/
│   │   ├── types.ts
│   │   ├── config.ts
│   │   └── errors.ts
│   ├── cors/
│   ├── headers/
│   ├── rate-limit/
│   ├── attack/
│   │   ├── request-validation/
│   │   ├── xss/
│   │   ├── injection/
│   │   ├── path-traversal/
│   │   └── prototype-pollution/
│   ├── browser/
│   │   ├── csrf/
│   │   ├── cookies/
│   │   └── policies/
│   ├── network/
│   │   ├── limits/
│   │   ├── timeout/
│   │   ├── concurrency/
│   │   └── cache/
│   ├── performance/
│   ├── seo/
│   └── observability/
├── tests/
│   ├── unit/
│   ├── integration/
│   ├── security/
│   └── compatibility/
├── examples/
├── docs/
├── scripts/
├── .github/
│   └── workflows/
├── README.md
├── FEATURES.md
├── BLUEPRINT.md
├── package.json
├── tsconfig.json
├── tsup.config.ts
└── vitest.config.ts
```

This is a target structure, not a claim that every directory or feature
already exists. Keep the implementation modular and avoid empty
abstractions created only to match the tree.

## 11. Implementation Roadmap

### N8 --- Request Validation & Network Boundaries

-   Define request validation configuration.
-   Implement content-type and body-size policies.
-   Add safe timeout and concurrency controls.
-   Define proxy and client-IP trust behavior.
-   Add unit and Express integration tests.

### N9 --- Attack Surface Protection

-   Implement path traversal and prototype-pollution defenses.
-   Add configurable XSS and injection detection.
-   Add HTTP parameter pollution and host-header policies.
-   Define monitor/enforce semantics.
-   Build adversarial and false-positive test cases.

### N10 --- Browser Security

-   Implement CSRF strategy and origin validation.
-   Add cookie and browser policy configuration.
-   Add CSP and cross-origin policy support.
-   Verify production error sanitization.
-   Test compatibility with Express 4 and 5.

### N11 --- Performance & Network

-   Add cache policy helpers and ETag integration.
-   Add compression integration where appropriate.
-   Verify resource limits and concurrency behavior.
-   Benchmark middleware overhead.
-   Ensure private responses are not cached by unsafe defaults.

### N12 --- SEO Integration

-   Add robots and `X-Robots-Tag` policies.
-   Add canonical-origin support where applicable.
-   Provide route-level crawler policies.
-   Test that private routes are not accidentally made indexable.

### N13 --- Security Audit & Adversarial Testing

-   Review every input boundary.
-   Test malformed, encoded, nested, and oversized payloads.
-   Test bypass attempts and false positives.
-   Review logging for sensitive-data leakage.
-   Run dependency and static analysis checks.
-   Review documentation for unsupported security claims.

### N14 --- Release Readiness

-   Run the complete test suite.
-   Verify TypeScript declarations and consumer compilation.
-   Verify ESM and CommonJS imports.
-   Test Express 4 and Express 5 compatibility.
-   Verify packed tarball contents and package exports.
-   Run supported Node.js version matrix in CI.
-   Review README, FEATURES, changelog, and migration notes.
-   Confirm CI is green before declaring release readiness.
-   Publish only after explicit release authorization.

## 12. Testing Strategy

Every feature must include appropriate tests.

-   Unit tests for configuration, matching, and policy logic.
-   Integration tests using real Express request/response flows.
-   Express 4 and Express 5 compatibility tests.
-   Positive and negative security test cases.
-   Malformed, encoded, nested, and oversized request tests.
-   False-positive tests for detection-based controls.
-   ESM and CommonJS consumer smoke tests.
-   TypeScript declaration and consumer compilation tests.
-   Package tarball verification.
-   Performance benchmarks for hot middleware paths.

A passing unit suite alone is not proof of complete security.

## 13. Performance Requirements

-   Keep hot-path work minimal.
-   Avoid unnecessary body parsing or repeated traversal.
-   Avoid unbounded memory allocations.
-   Prefer predictable algorithms and bounded configuration.
-   Make expensive detection options configurable.
-   Measure overhead with reproducible benchmarks.
-   Do not sacrifice security correctness for unverified performance
    claims.

## 14. Documentation Requirements

Document for every public feature:

-   What it protects against.
-   What it does not protect against.
-   Default behavior.
-   Configuration and examples.
-   HTTP status and response behavior.
-   False-positive considerations.
-   Compatibility notes.
-   Operational and proxy requirements.
-   Security limitations.

The README must distinguish implemented features from planned features.

## 15. Git & Release Governance

-   Use Conventional Commits.
-   Use the configured Git identity:
    `Shaon Kabir <shaonkabir98@gmail.com>`.
-   Keep changes scoped and reviewable.
-   Run tests and build checks before commits.
-   Do not commit secrets, tokens, private keys, or generated sensitive
    data.
-   Do not commit, push, publish, force-push, or perform irreversible
    operations without explicit authorization.
-   Never report a check as passed unless it was actually executed and
    its result verified.

## 16. Definition of Done

A feature is complete only when:

1.  Implementation exists and matches its documented behavior.
2.  TypeScript types and public exports are correct.
3.  Unit and integration tests pass.
4.  Security edge cases and false positives are tested.
5.  Express 4/5 compatibility is verified where applicable.
6.  Documentation accurately states behavior and limitations.
7.  Build and package verification pass.
8.  CI checks pass before release readiness is claimed.

## 17. Final Product Definition

HTTP Guard is a modular Express.js toolkit focused on three
responsibilities:

1.  **Protection Core** --- reduce common HTTP request attack surfaces.
2.  **Browser & Network Defense** --- strengthen browser-facing
    responses and HTTP resource handling.
3.  **SEO Integration** --- apply configurable, safe HTTP-level crawler
    and indexing policies.

It must remain honest about its security boundaries, lightweight in
production, compatible with its supported Express versions, and
verifiable through tests and CI.
