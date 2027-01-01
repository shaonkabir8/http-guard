# HTTP Guard --- Roadmap

> A forward-looking development plan for HTTP Guard, a modular HTTP
> security and performance middleware toolkit for Express.js.

This roadmap describes intended work, not a claim that any listed
feature is already implemented. Delivery order and scope may change
based on security review, compatibility requirements, and test results.

## Product principles

-   **Express.js first:** Keep the package focused on Express
    applications.
-   **Safe defaults:** Prefer secure, predictable defaults while keeping
    behavior configurable.
-   **Modular by design:** Applications should be able to adopt
    individual protections without enabling unrelated features.
-   **Backward compatibility:** Preserve the existing public
    APIs---`secure()`, `cors()`, `headers()`, and `rateLimit()`---unless
    a clearly documented major-version change is approved.
-   **Evidence over claims:** Security guarantees must be bounded,
    documented, and backed by tests.
-   **Lean runtime:** Keep production dependencies at zero where
    practical; treat any dependency addition as an explicit design
    decision.
-   **No false security promises:** HTTP Guard complements
    application-level security controls; it is not a complete WAF or a
    replacement for safe application code.

## Roadmap at a glance

  -----------------------------------------------------------------------
  Phase                   Focus                   Intended outcome
  ----------------------- ----------------------- -----------------------
  N8                      Foundation and API      Stable baseline,
                          stability               compatibility rules,
                                                  and clear configuration
                                                  contracts

  N9                      Request protection      Input validation and
                                                  suspicious-request
                                                  defenses

  N10                     Browser security        CSRF, cookie, origin,
                                                  and browser security
                                                  policies

  N11                     Network and performance Request limits,
                                                  timeouts, concurrency,
                                                  and response
                                                  optimization

  N12                     SEO integration         Configurable crawler
                                                  and indexing-related
                                                  HTTP policies

  N13                     Observability and       Security events,
                          hardening               redaction, edge-case
                                                  testing, and resilience

  N14                     Release readiness       Documentation, package
                                                  verification, CI, and
                                                  release gates
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## N8 --- Foundation and API stability

**Goal:** Establish a dependable base before expanding the security
surface.

### Planned work

-   Audit the existing source tree, exported APIs, and runtime behavior.
-   Document the current behavior and configuration of:
    -   `secure()`
    -   `cors()`
    -   `headers()`
    -   `rateLimit()`
-   Define compatibility expectations for Express 4 and Express 5.
-   Confirm supported Node.js versions and package module formats.
-   Review ESM and CommonJS exports and TypeScript declarations.
-   Define shared configuration validation and error-handling
    conventions.
-   Establish middleware ordering guidance.
-   Add regression tests for all existing public APIs.
-   Review production dependency policy and package contents.

### Exit criteria

-   Existing public APIs have documented, tested behavior.
-   ESM, CommonJS, and TypeScript consumer checks pass.
-   Supported Node.js and Express versions are explicitly stated.
-   No undocumented breaking behavior is introduced.

## N9 --- Request protection

**Goal:** Add configurable defenses against malformed and suspicious
HTTP requests.

### Planned work

-   Request validation primitives for configurable headers, query,
    params, and body constraints.
-   Request size and field-count limits where applicable.
-   Suspicious input pattern detection with clear false-positive
    controls.
-   XSS threat-pattern detection as a defense-in-depth signal.
-   Injection-indicator detection for SQL, NoSQL, and
    command-injection-like input.
-   Path traversal pattern detection.
-   Prototype-pollution and HTTP parameter-pollution defenses.
-   Host-header validation and allowed-host policies.
-   HTTP method allow/deny policies.
-   Configurable actions for detected requests, such as reject, report,
    or continue.
-   Security-focused tests for encoded, nested, malformed, and
    bypass-oriented inputs.

### Security boundary

Pattern detection is not a universal injection or XSS solution.
Applications must still use parameterized database queries, safe process
execution, context-aware output encoding, and trusted sanitization where
appropriate. Detection rules must not be presented as proof that
arbitrary application input is safe.

### Exit criteria

-   Each protection has explicit configuration and documented behavior.
-   False-positive and bypass cases are covered by tests.
-   Rejection responses do not disclose internal implementation details.
-   Detection and reporting do not expose raw secrets or sensitive
    payloads.

## N10 --- Browser security

**Goal:** Provide practical HTTP-level browser protections.

### Planned work

-   CSRF protection suitable for supported Express application patterns.
-   Secure cookie policy helpers.
-   Configurable origin validation.
-   Content Security Policy configuration.
-   Referrer-Policy configuration.
-   Cross-Origin-Resource-Policy (CORP).
-   Cross-Origin-Opener-Policy (COOP).
-   Cross-Origin-Embedder-Policy (COEP).
-   Safe defaults and explicit override behavior.
-   Tests for policy composition, conflicting settings, and middleware
    order.

### Exit criteria

-   Browser policies are configurable and documented with safe examples.
-   CSRF behavior and required application integration are explicit.
-   Cookie attributes are tested across supported configurations.
-   Policy conflicts and invalid configurations fail predictably.

## N11 --- Network and performance

**Goal:** Improve resilience and reduce avoidable HTTP overhead.

### Planned work

-   Request body and header size limits.
-   Request timeout controls.
-   Concurrency protection and configurable in-flight request limits.
-   Cache-Control policy helpers.
-   ETag integration guidance and compatible behavior.
-   Compression integration or configuration guidance.
-   Response header minimization and optimization.
-   Production-safe error responses.
-   Tests for slow requests, oversized requests, concurrent load, and
    cache behavior.
-   Benchmarks for middleware overhead and common request paths.

### Exit criteria

-   Resource limits behave predictably under boundary conditions.
-   Performance changes are measured against a recorded baseline.
-   Cache and compression behavior does not silently conflict with
    application configuration.
-   Production errors do not leak stack traces, secrets, or internal
    paths.

## N12 --- SEO integration

**Goal:** Offer HTTP-level controls that help applications express
crawler and indexing policies.

### Planned work

-   `X-Robots-Tag` response configuration.
-   Robots directives and crawler access policy helpers.
-   Canonical origin configuration for supported HTTP-level use cases.
-   Cache policy guidance for public and crawlable resources.
-   Configurable SEO-related response headers.
-   Tests for route-specific and global policy behavior.
-   Documentation explaining interaction with application-generated HTML
    and robots.txt.

### Exit criteria

-   SEO features remain opt-in and configurable.
-   Private or authenticated resources are not accidentally exposed to
    crawlers.
-   Documentation makes clear that HTTP Guard cannot guarantee search
    ranking improvements.
-   No arbitrary HTML injection is introduced as part of SEO
    functionality.

## N13 --- Observability and security hardening

**Goal:** Make security behavior diagnosable without creating a
data-leak risk.

### Planned work

-   Structured security event reporting.
-   Event categories and stable reason codes.
-   Configurable reporting hooks.
-   Sensitive-data redaction for headers, cookies, tokens, and request
    bodies.
-   Consistent error and rejection behavior.
-   Tests for malformed requests, unusual encodings, and middleware
    interactions.
-   Dependency, package, and configuration review.
-   Fuzz/property-based testing where it provides meaningful coverage.
-   Performance and memory regression checks.
-   Review of denial-of-service amplification risks in detection logic.

### Exit criteria

-   Security events are structured and useful.
-   Sensitive values are redacted by default.
-   Logging/reporting failures do not crash request handling.
-   Security and performance regression suites pass.
-   Known limitations are documented.

## N14 --- Release readiness

**Goal:** Prepare a verifiable, maintainable package release.

### Planned work

-   Complete public README and usage examples.
-   Complete `SECURITY.md`, `CONTRIBUTING.md`, and `CHANGELOG.md`.
-   Finalize license selection and add the approved license file.
-   Review `BLUEPRINT.md`, `FEATURES.md`, `USAGES.md`, `TEST.md`, and
    `ARCHITECTURE.md` against actual implementation.
-   Verify package exports, declaration files, and packed file contents.
-   Test installation from the generated package tarball.
-   Run supported Node.js and Express compatibility matrices in CI.
-   Run unit, integration, security, type-check, and package-consumer
    tests.
-   Review coverage reports without treating coverage percentage as
    proof of security.
-   Verify repository metadata, issue templates, and release workflow.
-   Publish only after all release gates are explicitly approved.

### Release gates

A release should not be described as ready until the following evidence
exists:

-   CI passes on the declared support matrix.
-   Tests pass from a clean install.
-   ESM and CommonJS consumer checks pass.
-   TypeScript consumer checks pass.
-   Package tarball contents are inspected.
-   Security-sensitive behavior and limitations are documented.
-   Changelog and versioning are reviewed.
-   Git working tree and intended commit contents are reviewed.
-   Publication has explicit authorization.

------------------------------------------------------------------------

## Ongoing maintenance

These activities apply across all phases:

-   Keep supported Node.js and Express versions current.
-   Review security reports and responsibly disclosed vulnerabilities.
-   Add regression tests for every confirmed defect.
-   Monitor middleware overhead and memory use.
-   Keep examples aligned with the actual exported API.
-   Review dependency changes and their supply-chain impact.
-   Avoid silently changing defaults in patch or minor releases.
-   Document migration steps for approved breaking changes.

## Explicitly out of scope

Unless separately proposed and approved, HTTP Guard will not become:

-   A full Web Application Firewall (WAF).
-   An authentication or authorization framework.
-   A password hashing, token generation, encryption, or key-management
    SDK.
-   A distributed rate-limiting service.
-   A universal SQL, NoSQL, command-injection, or XSS prevention system.
-   A browser DevTools controller or console-disabling tool.
-   A standalone general-purpose CLI application.
-   An SEO ranking or traffic guarantee.

## How to use this roadmap

Treat phase names as planning milestones, not release versions or
completion claims. Before starting a phase:

1.  Inspect the current implementation and repository state.
2.  Convert planned items into scoped issues with acceptance criteria.
3.  Confirm API compatibility and security boundaries.
4.  Implement incrementally with focused tests.
5.  Update documentation only after behavior is verified.
6.  Mark work complete only when its exit criteria are supported by
    evidence.

**Roadmap status:** Planning document. Feature implementation and phase
completion must be verified against the repository and CI.
