# HTTP Guard

**HTTP security middleware for Express.js.**

HTTP Guard is a lightweight, TypeScript-friendly middleware toolkit for strengthening the HTTP boundary of Node.js applications. It provides focused middleware for cross-origin policy, browser security headers, request-rate control, and a composed security setup.

The package is published as **`http-guard`**.

> HTTP Guard is a security layer, not a complete Web Application Firewall (WAF). It helps enforce selected HTTP and browser-facing policies, but it cannot make an application secure by itself or guarantee prevention of every attack.

## Highlights

- **Express middleware:** designed for Express.js applications.
- **Focused security controls:** CORS, security headers, and rate limiting.
- **Composed setup:** use `secure()` to apply the package's bundled security middleware.
- **TypeScript support:** includes package type declarations.
- **Dual module formats:** supports ESM and CommonJS consumers.
- **Lean runtime:** designed with zero production dependencies.
- **Express compatibility:** intended for Express 4 and Express 5 applications.

## Installation

Install HTTP Guard with your preferred package manager:

```bash
pnpm add @shaonkabir8/http-guard
```

```bash
npm install @shaonkabir8/http-guard
```

```bash
yarn add @shaonkabir8/http-guard
```

Install Express separately if it is not already part of your application:

```bash
pnpm add express
```

**Runtime requirement:** Node.js 20 or newer.

## Quick start

Use the composed `secure()` middleware to enable the package's bundled security setup:

```ts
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

Register global security middleware before the routes it should protect. Middleware order matters: body parsers, authentication, route handlers, and error handlers must be arranged according to the requirements of the application.

> The quick start uses the public `secure()` entry point. Review the installed version's TypeScript declarations and the [usage guide](./USAGES.md) before relying on specific configuration options.

## Use middleware individually

HTTP Guard also exposes focused middleware entry points:

- `cors()` — configures Cross-Origin Resource Sharing (CORS) behavior.
- `headers()` — applies browser-facing security response headers.
- `rateLimit()` — limits request frequency according to its configured policy.
- `secure()` — composes the package's security middleware.

```ts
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

The example demonstrates the middleware entry points. Configure each middleware using the option names and types declared by the exact version installed in your project; do not assume that illustrative options from a proposal or another version are available.

## Security capabilities

HTTP Guard focuses on practical HTTP-layer controls.

| Area | Responsibility |
|---|---|
| CORS | Apply an explicit cross-origin access policy for browser clients. |
| Security headers | Set browser-facing response security headers. |
| Rate limiting | Restrict request frequency to reduce abuse of exposed routes. |
| Middleware composition | Provide a convenient combined security setup through `secure()`. |

The broader project documentation also describes planned and potential work around request validation, XSS and injection-risk mitigation, browser policies, resource limits, caching, network performance, and HTTP-level SEO controls. These must not be treated as shipped capabilities unless they are present in the installed release and its public API.

## Security guidance and limitations

HTTP Guard is one layer in a defence-in-depth strategy. Keep application-level security controls in place.

### Cross-origin policy is not access control

CORS controls whether browsers make response data available to scripts from another origin. It is not authentication or authorization, and it does not stop non-browser clients from sending requests.

- Allow only origins that the application trusts.
- Keep allowed methods and headers as narrow as practical.
- Avoid wildcard origins when credentialed requests are required.
- Treat preflight behavior as part of the application’s cross-origin design.
- Use authentication, authorization, and CSRF protections where appropriate.

### Security headers need application-specific policies

Choose header values based on the application's assets, embedding requirements, and integrations. A restrictive Content Security Policy can break legitimate scripts, styles, frames, or other resources if it is not designed and tested for the application.

Enable HSTS only for HTTPS deployments and only after confirming the deployment and subdomain policy.

### Rate limiting is not a complete denial-of-service solution

An in-process limiter may be useful for a single application instance, but it does not automatically coordinate limits across multiple processes, containers, or regions. Distributed deployments may need a shared store or an upstream gateway.

### Injection and XSS require context-aware defenses

No generic HTTP middleware can guarantee prevention of all XSS, SQL injection, NoSQL injection, or command injection.

- Use parameterized queries or prepared statements for database access.
- Do not build shell commands by concatenating untrusted input; use safe process APIs and argument arrays.
- Validate input against the expected schema and business rules.
- Encode output for its destination context.
- Use a maintained HTML sanitizer when accepting user-authored HTML.
- Avoid treating pattern matching or request blocking as a substitute for safe application code.

HTTP Guard must not be represented as a universal sanitizer or a replacement for secure coding practices.

## Compatibility and package formats

HTTP Guard is designed for:

- Node.js 20 or newer.
- Express.js 4 and Express.js 5.
- JavaScript and TypeScript projects.
- ECMAScript module (ESM) and CommonJS consumers.

Check the installed package's `package.json` exports and generated declaration files if your build system uses a specific module-resolution mode.

## Documentation

The `/docs` directory contains the detailed project documentation:

| Document | Description |
|---|---|
| [BLUEPRINT.md](./docs/BLUEPRINT.md) | Product vision, scope, and technical blueprint. |
| [FEATURES.md](./docs/FEATURES.md) | Feature catalogue and capability status. |
| [USAGES.md](./docs/USAGES.md) | Integration patterns and practical usage guidance. |
| [TEST.md](./docs/TEST.md) | Testing strategy, coverage expectations, and quality gates. |
| [CLI.md](./docs/CLI.md) | Repository and package-manager workflows. |
| [ARCHITECTURE.md](./docs/ARCHITECTURE.md) | Internal design, module boundaries, and architecture decisions. |
| [ROADMAP.md](./docs/ROADMAP.md) | Planned development phases and release-readiness work. |

## Development

Clone the repository and install its dependencies:

```bash
git clone https://github.com/shaonkabir8/http-guard.git
cd http-guard
pnpm install --frozen-lockfile
```

Inspect the scripts declared in `package.json` before running checks. Common project checks may include:

```bash
pnpm typecheck
pnpm test
pnpm build
```

Run only scripts that exist in the current checkout. A successful local command does not imply that remote CI has passed.

## Project scope

HTTP Guard is intended to remain a focused HTTP security and performance middleware toolkit for Express.js.

It is not intended to be:

- A complete Web Application Firewall.
- An authentication or authorization framework.
- A password hashing, encryption, token-generation, or key-management SDK.
- A guaranteed defence against every injection or XSS technique.
- A distributed rate-limiting service.
- A standalone general-purpose CLI application.
- An SEO ranking or traffic guarantee.

Developer utilities are outside the project's scope.

## Contributing

Contributions should include tests for changed behavior, preserve compatibility where possible, and document security limitations clearly. Before opening a pull request:

1. Review the relevant architecture and usage documentation.
2. Run the applicable type checks, tests, and build scripts.
3. Check the diff for unintended changes and sensitive data.
4. Describe behavior changes, compatibility impact, and known limitations.

Do not claim a feature, test, benchmark, audit, or CI workflow has passed unless the result has actually been verified.

## Security reports

Please do not disclose exploitable vulnerabilities in public issues. Use the repository's private security reporting process if one is configured. If no private reporting channel is available, contact the maintainers privately before sharing exploit details publicly.

## License

See the repository's [`LICENSE`](./LICENSE) file for the applicable license terms.
