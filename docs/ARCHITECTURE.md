# ARCHITECTURE.md --- HTTP Guard

> Internal architecture and design boundaries for the HTTP Guard
> Express.js middleware toolkit.

## 1. Purpose

This document describes the intended architecture of HTTP Guard: its
modules, middleware lifecycle, configuration model, security boundaries,
package structure, and engineering constraints.

It is an architectural target. It does not assert that every proposed
module, API, or directory already exists in the repository. The
implementation, tests, `package.json`, and exported TypeScript
declarations remain the source of truth for what is currently shipped.

## 2. Product Definition

HTTP Guard is a modular HTTP security and performance middleware toolkit
for Express.js applications.

It focuses on three areas:

1.  **Protection Core** --- request-boundary policies and detection of
    common suspicious request patterns.
2.  **Browser & Network Defense** --- browser-facing response policies
    and bounded HTTP resource usage.
3.  **SEO Integration** --- configurable HTTP-level crawler and indexing
    directives.

HTTP Guard is not a complete application security platform, a full WAF,
an authentication framework, or a universal injection-prevention system.

## 3. Architecture Principles

-   **Modular:** features can be used independently where their
    dependencies and lifecycle allow.
-   **Composable:** applications can combine middleware explicitly.
-   **Secure by default:** defaults should be conservative, predictable,
    and documented.
-   **Backward compatible:** existing public APIs must not change
    silently.
-   **Type-safe:** public configuration and runtime validation should
    agree.
-   **Framework-focused:** Express.js is the supported integration
    target.
-   **Lightweight:** avoid unnecessary production dependencies and
    repeated hot-path work.
-   **Observable:** security decisions can be reported without leaking
    sensitive request data.
-   **Honest:** detection is not prevention, and no finite middleware
    can guarantee immunity from all attacks.
-   **Testable:** each policy must have unit and real Express
    integration coverage.

## 4. Technology and Runtime

  Concern                   Target
  ------------------------- ------------------------
  Runtime                   Node.js \>=20
  HTTP framework            Express.js 4 and 5
  Language                  TypeScript
  Module formats            ESM and CommonJS
  Package manager           pnpm
  Bundler                   tsup
  Test runner               Vitest
  CI                        GitHub Actions
  Production dependencies   Zero-dependency target

Express should be declared as an optional peer dependency where the
package design supports it. Runtime and peer dependency ranges must
match the versions actually tested in CI.

## 5. High-Level Architecture

``` mermaid
flowchart TD
    A[Express Application] --> B[HTTP Guard Public API]
    B --> C[Configuration Validation]
    C --> D[Middleware Composition]
    D --> E[Protection Core]
    D --> F[Browser & Network Defense]
    D --> G[SEO Integration]
    E --> H[Request Policy Decisions]
    F --> I[Response & Resource Policies]
    G --> J[Crawler & Indexing Headers]
    H --> K[Express Request Pipeline]
    I --> L[Express Response Pipeline]
    J --> L
    K --> M[Application Routes]
    M --> N[Application Error Handler]
    H -. optional safe events .-> O[Observability Adapter]
    I -. optional safe events .-> O
```

The diagram expresses logical responsibilities. It does not require all
features to be enabled or imply that all modules execute in the exact
same order.

## 6. Module Boundaries

### 6.1 Protection Core

Responsible for request-boundary checks and security-related middleware.

Candidate subdomains:

-   CORS policy.
-   Security headers.
-   Rate limiting.
-   Request validation.
-   XSS pattern detection.
-   SQL/NoSQL/command-injection indicator detection.
-   Path traversal detection.
-   Prototype-pollution protection.
-   HTTP parameter pollution policy.
-   Host and HTTP method policy.
-   Suspicious request classification.

The Protection Core must not own application authentication,
authorization, database query construction, or output rendering.

### 6.2 Browser & Network Defense

Responsible for browser-facing policies and HTTP resource boundaries.

Candidate subdomains:

-   CSRF protection.
-   Cookie policy helpers.
-   Origin validation.
-   CSP and cross-origin response policies.
-   Request-size limits.
-   Timeout and concurrency controls.
-   Cache-Control policies.
-   ETag integration.
-   Compression integration.
-   Production error-response sanitization.

The module must not claim to control browser DevTools. Server-side
controls can reduce exposure through response policies, safe error
handling, and deployment guidance, but cannot disable a user's local
browser tools.

### 6.3 SEO Integration

Responsible for configurable HTTP-level crawler and indexing policies.

Candidate subdomains:

-   `X-Robots-Tag`.
-   Robots-related response policies.
-   Canonical-origin configuration where a supported integration
    requires it.
-   Route-level public/indexable versus non-indexable policy.

This module must not expose private resources, promise ranking
improvements, or silently inject arbitrary HTML metadata.

## 7. Explicit Non-Goals

The architecture excludes:

-   General-purpose encryption or cryptography utilities.
-   Password hashing, token generation, HMAC signing, or key management.
-   Authentication and authorization framework.
-   Distributed rate-limiting service.
-   Full Web Application Firewall replacement.
-   Browser DevTools control.
-   General-purpose developer utilities.
-   Universal XSS or injection prevention.
-   Database driver abstraction.
-   Automatic SEO ranking guarantees.
-   Standalone CLI executable unless separately approved and
    implemented.

## 8. Public API Architecture

### 8.1 Compatibility-sensitive existing APIs

Preserve the existing public APIs:

``` ts
secure()
cors()
headers()
rateLimit()
```

Their actual signatures must be read from the current source and
declaration files. Existing behavior must not be changed silently.

### 8.2 Candidate future APIs

The following are architectural proposals only:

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

Do not export or document these as shipped APIs until they are
implemented, tested, and included in the package's public API review.

### 8.3 Unified middleware

A future unified middleware may compose multiple policy groups:

``` ts
app.use(
  secure({
    // Only options implemented and declared by the package
  }),
);
```

This is an integration sketch, not a configuration schema. Do not invent
option names or defaults before the implementation is designed.

## 9. Configuration Architecture

Configuration should follow these rules:

1.  Public options must have explicit TypeScript types.
2.  Runtime validation must reject invalid or contradictory values.
3.  Defaults must be documented and tested.
4.  Configuration objects should not be mutated unexpectedly.
5.  User callbacks must have documented error behavior.
6.  Unknown options should be handled consistently.
7.  Sensitive values must not be copied into error messages or logs.
8.  Module-specific options should remain module-specific unless a
    shared abstraction is justified.

Prefer immutable normalized internal configuration after validation.
Avoid repeatedly validating static configuration on every request.

## 10. Middleware Lifecycle

A typical middleware follows this logical lifecycle:

``` mermaid
sequenceDiagram
    participant Client
    participant Express
    participant Guard as HTTP Guard Middleware
    participant Events as Optional Event Reporter
    participant Route as Application Route

    Client->>Express: HTTP request
    Express->>Guard: Invoke middleware
    Guard->>Guard: Read relevant request fields
    Guard->>Guard: Apply configured policy
    alt Request accepted
        Guard->>Express: next()
        Express->>Route: Continue route pipeline
        Route-->>Client: Application response
    else Request rejected
        Guard->>Guard: Create safe rejection response
        opt Reporting enabled
            Guard->>Events: Emit redacted event
        end
        Guard-->>Client: Configured HTTP error response
    end
```

Actual behavior varies by middleware. Some policies operate on
responses, some require parsed request bodies, and some need to run
before body parsing. Middleware-specific ordering must be documented.

### Lifecycle requirements

-   Do minimal work before deciding whether a request can proceed.
-   Do not consume request streams unnecessarily.
-   Do not call `next()` more than once.
-   Do not send a response after headers have been sent.
-   Clean up timers, listeners, and concurrency state.
-   Avoid throwing from optional reporting callbacks into the request
    pipeline unless explicitly documented.
-   Handle client disconnects safely.

## 11. Middleware Ordering

There is no universal order that is correct for every Express
application. A typical application may follow this shape:

``` ts
const app = express();

// Configure proxy trust deliberately before relying on client IP.
app.use(/* trusted proxy configuration, if required */);

// Early HTTP policies.
app.use(/* CORS policy */);
app.use(/* security headers */);
app.use(/* rate limiting */);

// Bounded parsing.
app.use(express.json({ limit: '100kb' }));

// Routes.
app.use('/api', apiRouter);

// Application error handler last.
app.use(errorHandler);
```

Some request protections need access to raw request information; others
require parsed data. The implementation must state its prerequisites and
safe registration order.

## 12. Security Detection Architecture

### 12.1 Detection versus enforcement

A security check may have one or more supported outcomes:

-   Allow the request.
-   Report a suspicious signal.
-   Reject the request.
-   Apply a documented normalization step, only when safe and explicitly
    intended.

Do not treat every detection as a confirmed exploit. Detection rules
should be independently testable and configurable where necessary.

### 12.2 XSS

-   Prefer browser security policies such as CSP for defense in depth.
-   Do not rely on regex as a universal XSS defense.
-   Do not rewrite arbitrary user input silently.
-   Require context-aware output encoding in the application.
-   Use a dedicated sanitizer if an application intentionally accepts
    user-authored HTML.

### 12.3 Injection

-   Detect suspicious indicators only as an additional request signal.
-   Never replace parameterized database queries.
-   Never build shell commands by concatenating untrusted values.
-   Validate NoSQL query shapes and allowed keys in application code.
-   Document likely false positives and bypass limitations.

### 12.4 Request normalization

Normalization can change application meaning. Apply it only where the
behavior is well-defined, safe, and covered by tests. Preserve original
data where needed for application semantics and safe diagnostics.

## 13. Rate-Limit Architecture

The existing rate-limit API must retain its compatibility contract.

Architecture considerations:

-   Key generation and client identity.
-   Trusted proxy configuration.
-   Window and threshold semantics.
-   Response status and headers.
-   Cleanup and memory bounds.
-   Concurrency behavior.
-   Store abstraction only if justified by actual requirements.

An in-memory limiter is process-local. It does not coordinate limits
across multiple Node.js processes or hosts. Do not describe it as
distributed protection.

## 14. Browser and Network Architecture

### Browser policy

-   Serialize CSP and related headers predictably.
-   Avoid conflicting duplicate headers.
-   Make policy overrides explicit.
-   Do not set HSTS without appropriate HTTPS deployment assumptions.
-   Keep cookie policy helpers separate from authentication/session
    ownership.
-   Ensure CSRF strategy matches the application's token lifecycle.

### Resource boundaries

-   Enforce request size limits without unbounded buffering.
-   Use predictable timeout semantics.
-   Clean up concurrency counters after success, failure, timeout, and
    disconnect.
-   Avoid caching authenticated or personalized content publicly.
-   Ensure ETag and compression behavior follows HTTP semantics.
-   Keep response optimization configurable and measurable.

## 15. SEO Architecture

SEO integration should remain HTTP-level and declarative.

-   Configure crawler directives explicitly.
-   Support route-level exclusions.
-   Prevent accidental indexing directives on private resources.
-   Avoid assumptions about crawler compliance.
-   Keep HTML canonical and metadata generation in the application
    rendering layer unless a specific integration is implemented.

Robots directives are not access control. Private routes must still
enforce authentication and authorization.

## 16. Observability Architecture

Security reporting should be optional and safe.

A structured event may contain fields such as:

``` ts
interface SecurityEvent {
  type: string;
  action: 'allow' | 'monitor' | 'block';
  reason?: string;
  timestamp: number;
}
```

This is an illustrative event shape, not a confirmed exported type.

### Redaction requirements

Never report:

-   Passwords.
-   Session cookies.
-   Authorization headers.
-   Access or refresh tokens.
-   Private keys.
-   Full sensitive request bodies.
-   Other secrets supplied by the application.

Reporting should not create unbounded memory use or cause request
processing to fail unexpectedly.

## 17. Error Architecture

-   Validate static configuration at middleware construction where
    possible.
-   Provide actionable configuration errors without exposing secrets.
-   Use documented HTTP statuses for request rejection.
-   Avoid leaking internal stack traces to clients.
-   Preserve Express error middleware compatibility.
-   Do not swallow unexpected application errors without a documented
    reason.
-   Ensure optional event reporting cannot create recursive error loops.

## 18. Performance Architecture

-   Keep request-path operations bounded.
-   Avoid repeated parsing of the same data.
-   Avoid unbounded regular expressions and pathological matching
    behavior.
-   Avoid deep traversal of arbitrarily large objects without limits.
-   Prefer precompiled static policy structures.
-   Do not buffer large request bodies unnecessarily.
-   Benchmark with reproducible workloads.
-   Measure individual middleware and combined middleware overhead.

Performance optimization must not weaken the correctness of security
checks.

## 19. Proposed Source Layout

``` text
src/
├── index.ts
├── secure.ts
├── core/
│   ├── config.ts
│   ├── types.ts
│   ├── errors.ts
│   └── http.ts
├── cors/
├── headers/
├── rate-limit/
├── attack/
│   ├── request-validation/
│   ├── xss/
│   ├── injection/
│   ├── path-traversal/
│   └── prototype-pollution/
├── browser/
│   ├── csrf/
│   ├── cookies/
│   └── policies/
├── network/
│   ├── limits/
│   ├── timeout/
│   ├── concurrency/
│   └── cache/
├── performance/
├── seo/
└── observability/
```

This is a candidate layout. Follow the current repository conventions
and avoid creating empty directories or abstractions just to match this
diagram.

## 20. Dependency Architecture

-   Keep production dependencies at zero where feasible.
-   Prefer Node.js built-ins for basic runtime needs.
-   Avoid implementing complex sanitization or cryptographic algorithms
    from scratch.
-   If a feature requires a mature external implementation, evaluate an
    optional integration rather than claiming an incomplete in-house
    replacement.
-   Keep development-only dependencies out of production dependency
    metadata.
-   Review package size, license, maintenance, and security posture
    before adding a dependency.

The zero-production-dependency goal must not justify unsafe custom
security code.

## 21. Build and Package Architecture

The package should support:

-   ESM consumers.
-   CommonJS consumers.
-   TypeScript declarations.
-   Clear package exports.
-   Minimal published files.
-   Stable public entry points.

The `package.json`, tsup configuration, generated `dist` output, and
tarball must agree. Test the packed artifact in clean consumer fixtures,
not only source imports.

## 22. Testing Architecture

Every public feature requires:

-   Unit tests.
-   Express integration tests.
-   Allow and reject path tests.
-   Boundary and malformed-input tests.
-   False-positive tests for detection features.
-   TypeScript consumer tests where public types are involved.
-   ESM and CommonJS package tests.
-   Performance tests where hot-path overhead matters.

Test against Express 4 and Express 5, and against every Node.js version
claimed as supported.

See `TEST.md` for the detailed test matrix and release gates.

## 23. Documentation Architecture

Keep documentation responsibilities separate:

  File                Responsibility
  ------------------- --------------------------------------------------
  `README.md`         Product introduction, installation, quick start
  `BLUEPRINT.md`      Product vision, scope, roadmap
  `FEATURES.md`       Feature catalogue and status
  `USAGES.md`         Application integration and usage patterns
  `TEST.md`           Test strategy and quality gates
  `CLI.md`            Repository and package-manager command workflows
  `ARCHITECTURE.md`   Internal module boundaries and design decisions

Documentation must distinguish implemented, planned, experimental, and
unsupported features.

## 24. Delivery Roadmap

  Phase   Architecture focus
  ------- -----------------------------------------------------
  N8      Request validation and network boundaries
  N9      Attack-surface protection
  N10     Browser security
  N11     Performance and network policies
  N12     SEO integration
  N13     Security audit and adversarial testing
  N14     Compatibility, packaging, CI, and release readiness

Each phase must have implementation, tests, documentation, and review
evidence before being marked complete.

## 25. Architecture Decision Rules

Before adding a module or abstraction, answer:

1.  What specific HTTP security or performance responsibility does it
    own?
2.  Does it overlap with an existing module?
3.  Can it be tested independently?
4.  Does it add production dependencies?
5.  Does it alter an existing public API?
6.  What are its failure and false-positive modes?
7.  What data does it read, mutate, or log?
8.  What measurable benefit does it provide?

Reject abstractions that add complexity without a clear responsibility
or measurable benefit.

## 26. Definition of Architectural Completion

The architecture is considered implemented only when:

-   Public exports match the documented API.
-   Module boundaries exist in actual source code.
-   Configuration types and runtime behavior agree.
-   Middleware ordering and failure behavior are documented.
-   Security limitations are explicit.
-   Tests cover intended and adversarial behavior.
-   ESM, CommonJS, and TypeScript consumers work.
-   The packed package contains the expected files.
-   Required CI checks pass.

## 27. Non-Negotiable Engineering Rules

-   Do not claim planned features are implemented.
-   Do not claim universal protection against XSS or injection.
-   Do not treat detection as guaranteed prevention.
-   Do not log secrets or sensitive request payloads.
-   Do not silently break existing APIs.
-   Do not add encryption utilities or Developer Utilities back into
    scope without an explicit product decision.
-   Do not claim CI, tests, benchmarks, or audits passed unless the
    results were actually observed.
-   Do not commit, push, publish, force-push, or perform irreversible
    operations without explicit authorization.

------------------------------------------------------------------------

**Architecture statement:** HTTP Guard should remain a focused, modular
Express.js toolkit that strengthens HTTP request boundaries,
browser-facing responses, and network behavior while maintaining clear
security limits, compatibility, and verifiable engineering quality.
