# USAGES.md --- HTTP Guard

> Practical usage guide for the HTTP Guard Express.js middleware
> toolkit.

## 1. Purpose

This document describes how an Express.js application should integrate
HTTP Guard, configure its middleware, and verify the resulting behavior.

**Important:** examples below illustrate the intended integration style.
An example is not proof that an API or option is implemented in the
current package. Before copying an example into production, compare its
imports and configuration with the package's actual exports and
TypeScript definitions.

## 2. Requirements

-   Node.js 20 or newer.
-   Express.js 4 or 5.
-   A TypeScript or JavaScript project.
-   `http-guard` installed in the application.

Install the package:

``` bash
pnpm add @shaonkabir8/http-guard express
```

For an existing Express application where Express is already installed:

``` bash
pnpm add @shaonkabir8/http-guard
```

## 3. Basic Express Integration

The following is a conceptual example using the existing public
middleware names. Confirm the exact export shape in the installed
package.

``` ts
import express from 'express';
import { secure } from '@shaonkabir8/http-guard';

const app = express();

app.use(express.json());
app.use(secure());

app.get('/', (_req, res) => {
  res.json({ message: 'HTTP Guard is active' });
});

app.listen(3000, () => {
  console.log('Server listening on port 3000');
});
```

Register middleware before application routes when it is intended to
apply globally. Middleware ordering matters: parsers, authentication,
route handlers, and error handlers should be ordered according to the
behavior each feature requires.

## 4. Use Existing Middleware Individually

HTTP Guard preserves these compatibility-sensitive APIs:

-   `secure()`
-   `cors()`
-   `headers()`
-   `rateLimit()`

Conceptual example:

``` ts
import express from 'express';
import { cors, headers, rateLimit } from '@shaonkabir8/http-guard';

const app = express();

app.use(cors());
app.use(headers());
app.use(rateLimit());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.listen(3000);
```

Use only options documented by the installed version. Do not assume an
option name or default from an example found in an unreleased blueprint.

## 5. Configure CORS Carefully

CORS is a browser-enforced cross-origin access policy. It is not
authentication and does not prevent non-browser clients from making
requests.

Recommended practices:

-   Allow only trusted origins where possible.
-   Avoid wildcard origins when credentials are enabled.
-   Keep allowed methods and headers as narrow as the application
    permits.
-   Review preflight behavior.
-   Do not treat CORS as a substitute for authorization or CSRF
    protection.

Conceptual configuration:

``` ts
app.use(
  cors({
    origin: ['https://app.example.com'],
    credentials: true,
  }),
);
```

The option names above are illustrative. Verify the actual `cors()`
TypeScript signature before using them.

## 6. Security Headers

Security headers help browsers apply policies to responses. Choose
values based on the application's assets, embedding requirements, and
cross-origin integrations.

Common policies include:

-   Content-Security-Policy (CSP)
-   X-Content-Type-Options
-   Referrer-Policy
-   Cross-Origin-Resource-Policy
-   Cross-Origin-Opener-Policy
-   Cross-Origin-Embedder-Policy
-   Strict-Transport-Security (HTTPS deployments only)

Conceptual example:

``` ts
app.use(
  headers({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
      },
    },
  }),
);
```

This configuration shape is illustrative, not a guarantee of the current
API. A restrictive CSP can break scripts, styles, images, workers, or
third-party integrations. Test it against the real application before
enforcement.

Only enable HSTS when the site is correctly deployed over HTTPS and the
operational consequences are understood.

## 7. Rate Limiting

Rate limiting can reduce abusive request volume, brute-force attempts,
and resource exhaustion.

Recommended practices:

-   Apply stricter limits to sensitive endpoints such as login and
    password-reset routes.
-   Choose a key strategy appropriate to the deployment.
-   Configure Express proxy trust deliberately.
-   Do not trust client-supplied forwarded IP headers without a
    correctly configured trusted proxy boundary.
-   Explain whether the configured store is process-local or shared.

Conceptual example:

``` ts
app.use(
  rateLimit({
    windowMs: 60_000,
    max: 100,
  }),
);
```

The option names and semantics are illustrative. Check the installed
package's API documentation. An in-memory limiter is generally
process-local and does not provide a coordinated limit across multiple
application instances.

## 8. Request Parsing and Validation

Use explicit request parsing and validate data at the application
boundary.

``` ts
app.use(express.json({ limit: '100kb' }));

app.post('/api/profile', (req, res) => {
  const { displayName } = req.body ?? {};

  if (typeof displayName !== 'string' || displayName.length > 80) {
    return res.status(400).json({ error: 'Invalid displayName' });
  }

  return res.json({ ok: true });
});
```

Do not assume that JSON parsing or attack-pattern detection validates
the business meaning of a request. Validate types, lengths, allowed
values, ownership, and authorization in the application.

## 9. XSS Defense

Use layered defenses:

1.  Validate input according to the expected data model.
2.  Encode output for the exact HTML, attribute, URL, CSS, or JavaScript
    context.
3.  Use a well-maintained HTML sanitizer when users are intentionally
    allowed to submit HTML.
4.  Configure CSP as an additional browser-side defense.
5.  Avoid inserting untrusted strings into executable contexts.

HTTP Guard detection can help identify suspicious request patterns if
that feature is implemented and enabled. It cannot guarantee that every
XSS payload is detected, and it cannot replace context-aware output
encoding.

Do not blindly strip characters from all input. This can corrupt
legitimate data while still missing exploitable cases.

## 10. Injection Defense

For SQL databases, use parameterized queries or prepared statements:

``` ts
// Example only: adapt to the database driver's actual API.
const result = await db.query(
  'SELECT id, email FROM users WHERE email = $1',
  [email],
);
```

For NoSQL databases:

-   Build query objects from validated fields.
-   Do not pass arbitrary request objects directly into database query
    operators.
-   Enforce expected types and allowed keys.
-   Apply authorization independently of input validation.

For operating-system commands:

-   Prefer APIs that do not invoke a shell.
-   Pass arguments as separate values using safe process APIs.
-   Never concatenate untrusted input into a shell command.

Injection-pattern detection is an additional signal, not a replacement
for safe query and process construction.

## 11. CSRF and Cookie Security

For applications that authenticate users with cookies:

-   Use `Secure` in HTTPS environments.
-   Set an appropriate `HttpOnly` policy.
-   Choose `SameSite` deliberately.
-   Use a CSRF defense suited to the application's architecture.
-   Validate origins where appropriate.
-   Do not assume CORS alone prevents CSRF.

Cookie and CSRF configuration must be tested with the application's
login, logout, refresh, and cross-origin flows. Do not enable a token
strategy without implementing the corresponding token lifecycle.

## 12. Network and Resource Protection

Use bounded resource policies:

-   Limit request body sizes.
-   Set sensible request and upstream timeouts.
-   Bound concurrency for expensive operations.
-   Avoid unbounded buffering.
-   Return predictable errors for oversized or malformed requests.
-   Keep cache policies safe for authenticated and personalized
    responses.

Do not cache private responses as public content. Use
`Cache-Control: no-store` or an application-appropriate private policy
for sensitive responses.

Compression can reduce transfer size but consumes CPU. Enable it based
on measured workload and avoid compressing already-compressed content
unnecessarily.

## 13. SEO HTTP Policies

Use crawler directives only for content that is intended to be public.

Examples of HTTP-level directives include:

``` http
X-Robots-Tag: noindex, nofollow
```

Use `noindex` for resources that should not appear in search results,
where appropriate. Do not rely on robots.txt alone to protect private
resources: access control must be enforced by the application.

Canonical URLs and HTML metadata usually belong to the application's
rendering layer. HTTP Guard should not be assumed to generate or inject
arbitrary HTML metadata.

## 14. Production Error Handling

Do not send stack traces, internal paths, database errors, secrets, or
environment details to clients.

``` ts
app.use((err, _req, res, _next) => {
  // Log a sanitized diagnostic on the server.
  console.error('Request failed', {
    name: err?.name,
    message: 'Unhandled application error',
  });

  res.status(500).json({
    error: 'Internal Server Error',
  });
});
```

Use a production logging system with access controls and redaction.
Never log passwords, session cookies, bearer tokens, private keys, or
full sensitive request bodies.

## 15. Middleware Ordering

A typical application may use an order similar to this, adjusted for the
package's actual middleware requirements:

``` ts
const app = express();

// 1. Trust only the proxies that are actually under your control.
// app.set('trust proxy', ...);

// 2. Apply early HTTP-level policies.
app.use(/* CORS middleware */);
app.use(/* security headers middleware */);
app.use(/* rate limiting middleware */);

// 3. Parse bounded request bodies.
app.use(express.json({ limit: '100kb' }));

// 4. Register routes.
app.use('/api', apiRouter);

// 5. Register the application's error handler last.
app.use(errorHandler);
```

Some protections must run before body parsing, while others require
parsed input. Follow the specific middleware documentation and test the
complete order. Do not insert placeholder comments as if they were
working middleware.

## 16. Development and Production

### Development

-   Start with monitor or report-only behavior when available.
-   Inspect detection events and false positives.
-   Test CSP without breaking local development tools.
-   Keep test fixtures representative but free of real secrets.
-   Verify behavior using integration tests.

### Production

-   Enable only policies that have been validated.
-   Use HTTPS.
-   Configure trusted proxies explicitly.
-   Keep dependencies and Node.js supported versions updated.
-   Avoid verbose error responses.
-   Review logs for sensitive-data leakage.
-   Monitor rejected requests and rate-limit behavior.
-   Re-test after changing security policies.

## 17. Verification Checklist

Before deploying:

-   [ ] Confirm imports and options against the installed package types.
-   [ ] Run unit and integration tests.
-   [ ] Test Express 4 or 5 compatibility for the deployed version.
-   [ ] Verify CORS behavior from approved and unapproved origins.
-   [ ] Verify security headers on real responses.
-   [ ] Test rate limiting behind the production proxy.
-   [ ] Test oversized and malformed requests.
-   [ ] Test CSRF flows if cookie authentication is used.
-   [ ] Confirm private responses are not publicly cached.
-   [ ] Confirm error responses do not expose internals.
-   [ ] Review logs for tokens, cookies, and personal data.
-   [ ] Validate SEO directives on public and private routes.
-   [ ] Measure middleware overhead under representative load.

## 18. Security Disclaimer

HTTP Guard is an HTTP middleware toolkit, not a complete application
security solution. No middleware can guarantee that an application is
immune to XSS, SQL/NoSQL injection, command injection, account
compromise, business-logic abuse, or every other attack.

Use defense in depth: secure application code, parameterized database
access, output encoding, authentication, authorization, infrastructure
controls, monitoring, patch management, and security testing.

## 19. API Accuracy Rule

This guide intentionally distinguishes usage patterns from verified
package APIs. Before a release, replace illustrative option examples
with examples compiled and tested against the exact release. Every
documented example must pass the project's TypeScript or JavaScript
example checks and must reflect implemented behavior only.
