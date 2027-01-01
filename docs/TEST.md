# TEST.md --- HTTP Guard

> Testing strategy, quality gates, security validation, and release
> verification for HTTP Guard.

## 1. Purpose

This document defines how HTTP Guard must be tested before changes are
merged or a release is considered ready.

The test suite must verify:

-   Correct middleware behavior.
-   Express.js 4 and 5 compatibility.
-   Security controls and their documented limitations.
-   Safe handling of malformed and hostile requests.
-   TypeScript declarations and package exports.
-   ESM and CommonJS consumer compatibility.
-   Performance and resource-boundary behavior.
-   Package contents and CI reproducibility.

A passing test suite is evidence for the tested cases only. It is not
proof that the package is immune to every attack.

## 2. Test Environment

  Component         Requirement
  ----------------- --------------------
  Runtime           Node.js \>=20
  Framework         Express.js 4 and 5
  Package manager   pnpm
  Test runner       Vitest
  Language          TypeScript
  Build             tsup
  Module formats    ESM and CommonJS
  CI                GitHub Actions

Test against the Node.js versions declared in `package.json` and the CI
matrix. Do not claim a runtime version is supported solely because
another version passed locally.

## 3. Test Categories

### 3.1 Unit tests

Test isolated functions and policy logic:

-   Configuration validation.
-   Default values.
-   Header construction.
-   CORS origin matching.
-   Rate-limit key generation and window behavior.
-   Request-pattern detection.
-   Path normalization and traversal detection.
-   Prototype-pollution key handling.
-   HTTP method policies.
-   SEO directive generation.
-   Event formatting and sensitive-field redaction.

Unit tests must be deterministic and should not require external network
access.

### 3.2 Integration tests

Run middleware inside real Express applications and make HTTP requests
against them.

Verify:

-   Middleware registration and execution order.
-   Request and response behavior.
-   Correct status codes.
-   Headers on successful and rejected responses.
-   Error propagation and error-handler compatibility.
-   Behavior with JSON, URL-encoded, and unsupported content types where
    applicable.
-   Express 4 and Express 5 compatibility.

### 3.3 Security tests

Exercise both expected attacks and legitimate inputs that resemble
suspicious patterns.

Include:

-   XSS-like request payloads.
-   SQL injection indicators.
-   NoSQL operator and object-shape abuse.
-   Command-injection indicators.
-   Path traversal attempts.
-   Prototype-pollution keys.
-   HTTP parameter pollution.
-   Invalid or hostile Host and Origin values.
-   Oversized and malformed requests.
-   Rate-limit bypass attempts.
-   CSRF and cookie-policy scenarios where implemented.

Do not treat a detector's match as proof that an exploit would succeed.
Test the actual documented middleware outcome.

### 3.4 Compatibility tests

Verify:

-   Express 4 integration.
-   Express 5 integration.
-   Node.js versions in the declared support matrix.
-   ESM imports.
-   CommonJS `require()` usage.
-   TypeScript consumer compilation.
-   Public exports and declaration files.
-   Optional peer-dependency behavior.

### 3.5 Performance tests

Measure representative middleware overhead:

-   Baseline Express route without HTTP Guard.
-   Route with each middleware enabled independently.
-   Route with the unified middleware enabled.
-   Typical request payload.
-   Large but permitted request payload.
-   Rejected oversized request.
-   High request concurrency.

Record the runtime, hardware/runner context, payload sizes, number of
iterations, and methodology. Avoid publishing unsupported performance
claims based on a single run.

## 4. Existing API Regression Suite

The following compatibility-sensitive APIs must have regression
coverage:

``` ts
secure()
cors()
headers()
rateLimit()
```

For each API, test:

-   Existing documented invocation.
-   Existing documented options.
-   Default behavior.
-   Invalid configuration.
-   Expected response headers and status codes.
-   Error and edge-case behavior.
-   TypeScript declaration compatibility.

Do not change expected behavior merely to make a test pass. If a
breaking change is necessary, obtain approval and document it for a
major release.

## 5. Protection Core Test Matrix

### 5.1 CORS

  -----------------------------------------------------------------------
  Scenario                            Expected result
  ----------------------------------- -----------------------------------
  Allowed origin                      Configured access policy is
                                      returned

  Disallowed origin                   Access is not granted

  No Origin header                    Behavior follows documented policy

  Preflight request                   Configured methods and headers are
                                      handled

  Credentials enabled with wildcard   Invalid or unsafe configuration is
  origin                              rejected

  Malformed Origin                    No accidental trust
  -----------------------------------------------------------------------

Test exact origin matching, scheme differences, ports, subdomains, and
trailing-dot behavior as applicable.

### 5.2 Security headers

Verify configured headers are present and have the expected values.

Test:

-   Default policy.
-   Custom policy.
-   Disabled policy.
-   Conflicting configuration.
-   Header override behavior.
-   HTTPS-specific behavior such as HSTS.
-   CSP directives and serialization.

Do not assert that a header alone prevents all attacks. Test browser
policy configuration and document its limitations.

### 5.3 Rate limiting

Test:

-   Requests below the configured threshold.
-   Request at the threshold.
-   Requests above the threshold.
-   Window reset.
-   Independent client keys.
-   Custom key generation.
-   Missing or malformed client identifiers.
-   Trusted proxy and untrusted forwarded-header behavior.
-   Concurrent requests.
-   Store errors, if custom stores are supported.

Verify the documented status code and rate-limit response headers. Test
whether the store is process-local or shared and document the result.

### 5.4 Request validation

Test:

-   Valid request body.
-   Invalid JSON.
-   Unsupported content type.
-   Missing required fields.
-   Incorrect field types.
-   Excessive string length.
-   Unexpected properties.
-   Empty and null values.
-   Encoded and Unicode input.
-   Oversized body.

Business validation and authorization must remain application
responsibilities.

### 5.5 XSS detection and defense

Use a test corpus containing representative patterns:

-   Script-element-like input.
-   Event-handler-like attributes.
-   JavaScript URL schemes.
-   Encoded and mixed-case forms.
-   Nested and malformed markup.
-   Benign text containing words such as `script`.
-   Legitimate HTML when the application intentionally permits it.

Verify:

-   Detection behavior.
-   Monitor versus blocking behavior, if supported.
-   False-positive behavior.
-   No unexpected mutation of application data.
-   Correct security-event output.
-   CSP behavior independently from request detection.

Never claim universal XSS prevention from a finite payload corpus.

### 5.6 Injection detection

Test SQL, NoSQL, and command-injection indicators separately.

Include:

-   Common operator and quote patterns.
-   Encoded input.
-   Nested object structures.
-   Unexpected query operators.
-   Benign text resembling an attack pattern.
-   Normal identifiers and search terms.
-   Unicode and whitespace variations.

Verify the configured detection or enforcement outcome. Also test
application examples using parameterized database queries and safe
process APIs. Middleware tests cannot establish that an application's
database or shell usage is safe.

### 5.7 Path traversal

Test:

-   Relative traversal sequences.
-   URL-encoded traversal.
-   Mixed separators.
-   Repeated separators.
-   Absolute-path-like input.
-   Unicode and normalization edge cases.
-   Benign filenames containing dots.

Verify normalization and policy behavior without relying only on
substring matching.

### 5.8 Prototype pollution

Test dangerous property names and nested objects, including:

-   `__proto__`
-   `constructor`
-   `prototype`

Verify that detection or rejection does not corrupt legitimate payloads
and that the middleware does not merge untrusted objects into sensitive
prototypes.

### 5.9 HTTP parameter pollution

Test:

-   Repeated query keys.
-   Repeated form keys.
-   Array-style keys.
-   Mixed scalar and array values.
-   Duplicate security-sensitive parameters.

Verify the configured behavior: reject, preserve, or normalize. Never
silently assume all Express parsers represent duplicates identically.

### 5.10 Host and method policies

Test:

-   Allowed Host values.
-   Unrecognized Host values.
-   Host values with ports.
-   Malformed Host values.
-   Trusted proxy behavior.
-   Allowed HTTP methods.
-   Disallowed methods.
-   `OPTIONS` and `HEAD` behavior where relevant.

## 6. Browser & Network Defense Test Matrix

### 6.1 CSRF

Where CSRF protection is implemented, test:

-   Valid token.
-   Missing token.
-   Invalid token.
-   Reused or expired token, if applicable.
-   Safe methods.
-   State-changing methods.
-   Origin validation.
-   Cookie-authenticated requests.
-   Token issuance and verification lifecycle.

Verify that the strategy is documented and that safe methods are not
accidentally blocked.

### 6.2 Cookie policies

Verify:

-   `Secure`.
-   `HttpOnly`.
-   `SameSite`.
-   Path and Domain behavior.
-   Expiration and Max-Age behavior.
-   HTTPS and local-development differences.

Do not overwrite application cookie settings unexpectedly.

### 6.3 Browser security policies

Test:

-   CSP serialization.
-   Referrer-Policy.
-   CORP.
-   COOP.
-   COEP.
-   Conflicting or invalid values.
-   Header omission when disabled.

CSP should be tested against representative application resources. A
syntactically valid policy can still break the application.

### 6.4 Request size limits

Test:

-   Payload below the limit.
-   Payload exactly at the limit.
-   Payload above the limit.
-   Missing Content-Length.
-   Incorrect Content-Length.
-   Chunked transfer where supported by the test environment.
-   Malformed request bodies.

Verify bounded memory behavior and the documented rejection status.

### 6.5 Timeouts and concurrency

Test:

-   Request completing before timeout.
-   Request exceeding timeout.
-   Slow request behavior.
-   Concurrent requests below the configured limit.
-   Concurrent requests above the configured limit.
-   Client disconnect.
-   Cleanup after completion or cancellation.

Ensure timers, listeners, and concurrency counters are cleaned up. Avoid
flaky tests based on extremely tight timing thresholds.

### 6.6 Caching, ETag, and compression

Test:

-   Public cache policy.
-   Private and personalized response policy.
-   `no-store` behavior.
-   ETag generation and conditional requests.
-   `If-None-Match` behavior.
-   Compression negotiation.
-   Unsupported encodings.
-   Already-compressed content where applicable.
-   Correct `Vary` behavior.

Never allow private responses to become publicly cacheable due to a
broad default.

### 6.7 Production error responses

Test that client responses do not expose:

-   Stack traces.
-   Internal filesystem paths.
-   Database connection details.
-   Environment variables.
-   Tokens or cookies.
-   Private keys or other secrets.

Verify that internal diagnostics remain useful while sensitive values
are redacted.

## 7. SEO Test Matrix

Test:

-   `X-Robots-Tag` values.
-   Public route indexing policy.
-   Private route exclusion.
-   Route-level overrides.
-   Conflicting directives.
-   Canonical-origin configuration, if implemented.
-   Invalid or missing canonical-origin settings.

Verify that SEO middleware does not grant access to private resources
and does not claim to generate HTML metadata unless that behavior is
explicitly implemented.

## 8. Security Event and Logging Tests

Verify:

-   Event schema is stable and documented.
-   Event severity and action are accurate.
-   No password, token, cookie, authorization header, or private key is
    logged.
-   Sensitive request bodies are not copied into logs.
-   Reporting callback failures do not unexpectedly crash request
    handling.
-   Logging can be disabled or configured as documented.
-   Events do not create unbounded memory growth.

Use synthetic secrets in tests and assert that they never appear in
captured logs.

## 9. TypeScript and Package Tests

Test a clean consumer project against the built package:

-   Import every documented public API.
-   Compile valid configuration.
-   Reject invalid configuration at compile time where types are
    intended to enforce it.
-   Confirm declarations reference no unavailable internal paths.
-   Confirm ESM and CommonJS entry points resolve.
-   Confirm package exports and files are correct.
-   Confirm optional peer dependencies behave as documented.

Do not test only source imports. Consumer tests must exercise the
package's built output.

## 10. Suggested Test Layout

``` text
tests/
├── unit/
│   ├── config.test.ts
│   ├── cors.test.ts
│   ├── headers.test.ts
│   ├── rate-limit.test.ts
│   ├── request-validation.test.ts
│   ├── xss.test.ts
│   ├── injection.test.ts
│   ├── path-traversal.test.ts
│   ├── prototype-pollution.test.ts
│   └── seo.test.ts
├── integration/
│   ├── express4.test.ts
│   ├── express5.test.ts
│   ├── middleware-order.test.ts
│   ├── browser-security.test.ts
│   └── network-limits.test.ts
├── security/
│   ├── adversarial-payloads.test.ts
│   ├── false-positives.test.ts
│   ├── sensitive-data-redaction.test.ts
│   └── resource-exhaustion.test.ts
├── compatibility/
│   ├── esm-consumer.test.ts
│   ├── cjs-consumer.test.ts
│   └── types-consumer.test.ts
└── fixtures/
    └── payloads/
```

The tree is a suggested organization. Adapt it to the repository's
current structure rather than creating empty test files.

## 11. Local Verification Commands

Run the scripts that actually exist in `package.json`. A typical
workflow may look like:

``` bash
pnpm install --frozen-lockfile
pnpm typecheck
pnpm test
pnpm build
pnpm typecheck:examples
node scripts/verify-pack.mjs
git diff --check
```

If a script is not defined, do not silently skip the missing gate or
report it as passed. Inspect `package.json` and use the repository's
actual script names.

For a focused test run, use the project's supported Vitest command, for
example:

``` bash
pnpm exec vitest run tests/unit
```

Adjust the path to match the repository's real test layout.

## 12. CI Quality Gates

The CI workflow should:

1.  Install the declared Node.js and pnpm versions.
2.  Install dependencies using the frozen lockfile.
3.  Run type checking.
4.  Run unit and integration tests.
5.  Build the package.
6.  Compile examples and consumer type tests.
7.  Verify ESM and CommonJS package entry points.
8.  Verify the packed tarball.
9.  Run security and dependency checks where configured.
10. Upload useful test and coverage reports.

CI must fail when a required gate fails. Do not use `continue-on-error`
for mandatory release gates.

## 13. Coverage Policy

Coverage is a diagnostic measure, not a security guarantee.

-   Track statement, branch, function, and line coverage.
-   Prioritize meaningful branch coverage for security decisions.
-   Test both allow and deny paths.
-   Test malformed and boundary inputs.
-   Avoid writing tests solely to increase percentage.
-   Review uncovered security-sensitive code.

If the repository defines coverage thresholds, enforce them in CI. Do
not invent or report a coverage percentage without a real test run.

## 14. Test Reliability Rules

-   Avoid dependence on public internet services.
-   Use deterministic clocks or fake timers where suitable.
-   Use isolated ports or in-memory request tools.
-   Clean up servers, timers, listeners, and temporary files.
-   Avoid shared mutable state between tests.
-   Do not rely on test execution order.
-   Use bounded timeouts with enough tolerance for CI.
-   Keep attack payload fixtures synthetic and non-sensitive.
-   Reproduce and document flaky failures instead of rerunning until
    green.

## 15. Release Readiness Checklist

A release candidate is ready for review only when:

-   [ ] All required unit tests pass.
-   [ ] All required integration tests pass.
-   [ ] Security tests pass.
-   [ ] False-positive cases are reviewed.
-   [ ] Express 4 compatibility is verified.
-   [ ] Express 5 compatibility is verified.
-   [ ] Supported Node.js matrix passes in CI.
-   [ ] TypeScript consumer compilation passes.
-   [ ] ESM consumer smoke test passes.
-   [ ] CommonJS consumer smoke test passes.
-   [ ] Build succeeds.
-   [ ] Packed tarball verification succeeds.
-   [ ] Package contents and exports are reviewed.
-   [ ] Documentation examples are checked against actual APIs.
-   [ ] No secrets or sensitive test artifacts are included.
-   [ ] CI is green on the release commit.

A release is not authorized merely because these checks pass. Publishing
still requires explicit release authorization.

## 16. Failure Reporting Template

For each failure, record:

``` text
Test:
Environment:
Node.js version:
Express version:
Command:
Expected:
Actual:
Reproduction steps:
Relevant logs:
Suspected area:
```

Never include real credentials, tokens, cookies, private keys, or
sensitive production payloads in a report.

## 17. Non-Negotiable Rule

Never claim a test, benchmark, audit, compatibility check, or CI
workflow passed unless it was actually executed and the result was
observed. Separate local results from CI results, and separate
implemented behavior from planned coverage.
