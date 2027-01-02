<div align="center">
  <h1>🛡️ http-guard</h1>

  <p><b>Zero-dependency, production-grade security middleware for Express.js (v4 &amp; v5).</b></p>

  <p>
    CORS, security headers, and rate limiting — unified in one <code>secure()</code> call or
    modularized into three independent handlers with strict startup validation and zero runtime footprint.
  </p>

  <p>
    <a href="https://www.npmjs.com/package/@shaonkabir8/http-guard">
      <img src="https://img.shields.io/npm/v/http-guard?style=flat-square&color=7c5cff&label=npm" alt="npm version" />
    </a>
    <a href="https://www.npmjs.com/package/@shaonkabir8/http-guard">
      <img src="https://img.shields.io/npm/dm/http-guard?style=flat-square&color=ec4899&label=downloads" alt="npm downloads" />
    </a>
    <a href="https://github.com/shaonkabir8/http-guard/blob/main/LICENSE">
      <img src="https://img.shields.io/badge/license-MIT-blue.svg?style=flat-square&color=3b82f6" alt="License" />
    </a>
    <img src="https://img.shields.io/badge/dependencies-0-success.svg?style=flat-square&color=4ade80" alt="Zero Runtime Dependencies" />
    <img src="https://img.shields.io/badge/typescript-100%25-blueviolet.svg?style=flat-square" alt="TypeScript" />
    <img src="https://img.shields.io/badge/coverage-97.7%25-green.svg?style=flat-square" alt="Test Coverage" />
    <img src="https://img.shields.io/badge/tests-192%20passing-brightgreen.svg?style=flat-square" alt="192 Tests Passing" />
    <a href="https://nodejs.org">
      <img src="https://img.shields.io/badge/node-%3E%3D20-339933.svg?style=flat-square&logo=node.js&logoColor=white" alt="Node.js 20+" />
    </a>
    <a href="https://expressjs.com">
      <img src="https://img.shields.io/badge/express-4.x%20%7C%205.x-000000.svg?style=flat-square&logo=express&logoColor=white" alt="Express 4 &amp; 5" />
    </a>
    <img src="https://img.shields.io/badge/modules-ESM%20%7C%20CJS-yellow.svg?style=flat-square" alt="ESM and CJS" />
  </p>

  <p>
    <a href="https://www.buymeacoffee.com/shaonkabir8">
      <img src="https://img.shields.io/badge/Buy%20Me%20a%20Coffee-☕-FFDD00?style=flat-square&logo=buy-me-a-coffee&logoColor=black" alt="Buy Me a Coffee" />
    </a>
    <a href="https://github.com/sponsors/shaonkabir8">
      <img src="https://img.shields.io/badge/Sponsor-💖-EA4AAA?style=flat-square&logo=githubsponsors&logoColor=white" alt="GitHub Sponsors" />
    </a>
  </p>

  <p>
    <a href="#-quick-start">🚀 Quick Start</a> ·
    <a href="#-why-http-guard">🎯 Why http-guard?</a> ·
    <a href="#-api-reference">📖 API Reference</a> ·
    <a href="#-security-model--safe-defaults">🛡️ Security Model</a> ·
    <a href="#-migration-guide">🔁 Migration</a> ·
    <a href="#-use-cases">💼 Use Cases</a> ·
    <a href="#-support--sponsor">💖 Sponsor</a> ·
    <a href="#-faq">❓ FAQ</a>
  </p>

</div>

---

## 📖 Table of Contents

- [⚡ The Problem](#-the-problem)
- [📦 Installation](#-installation)
- [🚀 Quick Start](#-quick-start)
- [🎯 Why http-guard?](#-why-http-guard)
- [🛡️ Security Model & Safe Defaults](#-security-model--safe-defaults)
- [🧭 Middleware Execution Order](#-middleware-execution-order)
- [📖 API Reference](#-api-reference)
- [🎛️ Options Reference](#-options-reference)
- [🔁 Migration Guide](#-migration-guide)
- [🛰️ Reverse Proxy Considerations](#-reverse-proxy-considerations)
- [💼 Use Cases](#-use-cases)
- [❓ FAQ](#-faq)
- [🗺️ Roadmap](#-roadmap)
- [🤝 Contributing](#-contributing)
- [💖 Support & Sponsor](#-support--sponsor)
- [📄 License](#-license)

---

## ⚡ The Problem

Securing an Express application today typically requires stitching together **3 to 5 separate packages** — `helmet`, `cors`, `express-rate-limit`, and friends — while:

- 🧩 Maintaining **disparate configuration objects** with different naming conventions.
- 🔀 Navigating **conflicting TypeScript typings** and version mismatches between packages.
- 📦 Pulling in **dozens of transitive dependencies** that bloat your install and widen your supply-chain attack surface.
- 🐛 Silently shipping **insecure defaults** because validation is loose or happens at request time instead of startup.

**`http-guard` solves this.** Built specifically for modern Node.js (20+) and Express (4 & 5), it delivers hardened security defaults and enterprise-grade protection out of the box with **zero runtime dependencies**, full ESM + CommonJS support, and strict startup configuration validation.

---

## 📦 Installation

```bash
# Pick your package manager
npm install @shaonkabir8/http-guard
pnpm add @shaonkabir8/http-guard
yarn add @shaonkabir8/http-guard
bun add @shaonkabir8/http-guard
```

> **Requirements:** Node.js **20+** and **Express 4.18+ or Express 5**.
> Express is an optional peer dependency — install it alongside if you haven't already.

```bash
npm install express http-guard
```

---

## 🚀 Quick Start

### Option A — The Unified Middleware (Recommended)

Protect your entire Express app with safe defaults in a single line:

```typescript
import express from 'express';
import { secure } from '@shaonkabir8/http-guard';

const app = express();

// Enables nosniff, SAMEORIGIN, strict referrer policy, rate limiting (100 req/min),
// and blocks cross-origin requests until explicitly configured.
app.use(secure());

app.get('/api/data', (req, res) => {
  res.json({ ok: true, message: 'Secured with http-guard!' });
});

app.listen(3000, () => console.log('🚀 Server running on port 3000'));
```

Verify the response headers:

```bash
curl -i http://127.0.0.1:3000/api/data
```

```http
HTTP/1.1 200 OK
X-Content-Type-Options: nosniff
X-Frame-Options: SAMEORIGIN
Referrer-Policy: strict-origin-when-cross-origin
RateLimit-Limit: 100
RateLimit-Remaining: 99
```

### Option B — Modular Middleware

Use only what you need, exactly where you need it:

```typescript
import express from 'express';
import { cors, headers, rateLimit } from '@shaonkabir8/http-guard';

const app = express();

// Apply global security headers
app.use(headers());

// Throttle login routes specifically
app.post('/api/login', rateLimit({ windowMs: 60000, max: 5 }), (req, res) => {
  // Login handler...
});

// Enable CORS for trusted frontend origins
app.use('/api', cors({
  origin: ['https://app.example.com'],
  credentials: true,
}));
```

---

## 🎯 Why http-guard?

| Feature | `http-guard` | Traditional Stack (`helmet` + `cors` + `express-rate-limit`) |
| :--- | :---: | :---: |
| **Runtime Dependencies** | **0** ✅ | 15–30+ transitive packages |
| **Startup Validation** | **Strict** — throws synchronously on invalid configs ✅ | Loose / silent runtime warnings |
| **Wildcard + Credentials Protection** | **Automatic block** — throws on `origin: '*' + credentials: true` ✅ | Often misconfigured / insecure defaults |
| **Express 4 & 5 Compatibility** | **Native** — ESM & CJS dual build ✅ | Mixed typings & wrapper issues |
| **Memory Management** | **Bounded** — `maxKeys` protection against RAM exhaustion ✅ | Requires store configuration for clustering |
| **Test & Type Safety** | **192 tests · 97.7% coverage · 100% TypeScript** ✅ | Fragmented across packages |
| **Bundle & Boot Speed** | **Instant** — < 5ms require time ✅ | Heavier package trees |

**In short:** you get the security of three industry-standard libraries, the ergonomics of one, and the dependency footprint of none.

---

## 🛡️ Security Model & Safe Defaults

When initialized with empty options (`secure()`), `http-guard` enforces these production-ready defaults:

1. **`X-Content-Type-Options: nosniff`** — Prevents MIME-type sniffing.
2. **`X-Frame-Options: SAMEORIGIN`** — Defends against clickjacking attacks.
3. **`Referrer-Policy: strict-origin-when-cross-origin`** — Protects user privacy on external links.
4. **Rate Limiting** — Fixed-window limiter capping clients at **100 requests per 60 seconds**, keyed securely by `req.ip`.
5. **CORS Isolation** — Closed by default (`origin: false`) until explicit origins are allowlisted.

> 🚨 **The Zero Wildcard Credentials Bug:** Combining `origin: true` or `"*"` with `credentials: true` is a notorious security vulnerability that allows arbitrary sites to steal authenticated user data. `http-guard` **throws a `ConfigurationError` synchronously at startup** if this unsafe combination is detected — long before a single request reaches your server.

### Additional Security Guarantees

- ✅ **Headers already set by your app are preserved** — http-guard never overwrites custom values.
- ✅ **`X-XSS-Protection` is intentionally not emitted** — it is deprecated and can introduce vulnerabilities in older browsers.
- ✅ **`Vary: Origin` is added automatically** whenever CORS policy depends on the request origin.
- ✅ **Rate-limit counters saturate at `max + 1`** — small, bounded, and immune to integer overflow.
- ✅ **Origin callbacks are synchronous** — no async surprises at request time.

---

## 🧭 Middleware Execution Order

When using `secure()`, modules always run in this fixed, predictable order:

```text
Incoming Request
       │
       ▼
┌─────────────────────────────────────┐
│  secure({ ... })                    │
│                                     │
│   ┌─────────────────────────────┐   │
│   │  1. headers()               │   │  ← X-Frame-Options, CSP, HSTS, …
│   └─────────────────────────────┘   │
│                │                    │
│                ▼                    │
│   ┌─────────────────────────────┐   │
│   │  2. cors()                  │   │  ← Origin check, preflight 204
│   └─────────────────────────────┘   │
│                │                    │
│                ▼                    │
│   ┌─────────────────────────────┐   │
│   │  3. rateLimit()             │   │  ← 429 if over limit
│   └─────────────────────────────┘   │
│                │                    │
└────────────────┼────────────────────┘
                 ▼
           Your Routes
```

**Why headers run first:** preflight responses and rate-limit `429` rejections *also* carry security headers — no response ever escapes the baseline policy.

---

## 📖 API Reference

Four factory functions and two robust error classes:

| Export | Returns / Description |
| :--- | :--- |
| **`secure(options?)`** | Unified middleware: applies security headers, CORS, and rate limiting in sequence. Pass `false` to disable any module. |
| **`cors(options?)`** | Standalone CORS handler with origin allowlisting, method restriction, and preflight `204` caching. |
| **`headers(options?)`** | Standalone security-headers handler. Existing application headers are respected and preserved. |
| **`rateLimit(options?)`** | Standalone fixed-window rate limiter responding with `429 Too Many Requests` and standard `RateLimit-*` headers. |
| **`ConfigurationError`** | Thrown **synchronously** at startup for invalid options, unknown keys, or unsafe security permutations. Exposes `module` and `option` properties. |
| **`InvalidClientKeyError`** | Passed to `next(err)` if a custom `keyGenerator` function returns an unusable or falsy client key. |

### Error Handling Example

```typescript
import { secure, ConfigurationError } from '@shaonkabir8/http-guard';

try {
  secure({ cors: { origin: true, credentials: true } });
} catch (err) {
  if (err instanceof ConfigurationError) {
    console.error(`Invalid config in ${err.module}.${err.option}: ${err.message}`);
  }
}
```

Runtime failures — such as a throwing origin callback or an invalid rate-limit key — are forwarded to Express via `next(err)`. `InvalidClientKeyError` is exported for this case.

---

## 🎛️ Options Reference

### `secure(options)`

| Option | Type | Default | Description |
| :--- | :--- | :---: | :--- |
| `cors` | `boolean \| CorsOptions` | `true` | Enable/disable or configure the CORS module |
| `headers` | `boolean \| HeadersOptions` | `true` | Enable/disable or configure the headers module |
| `rateLimit` | `boolean \| RateLimitOptions` | `true` | Enable/disable or configure the rate-limit module |

### `cors(options)`

| Option | Type | Default |
| :--- | :--- | :---: |
| `origin` | `boolean \| string \| RegExp \| (origin, cb) => void \| Array<...>` | `false` |
| `methods` | `string[]` | `['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE']` |
| `allowedHeaders` | `string[] \| string` | `['Content-Type', 'Authorization', 'X-Requested-With']` |
| `credentials` | `boolean` | `false` |
| `maxAge` | `number` (seconds) | `600` |

### `headers(options)`

| Option | Type | Default |
| :--- | :--- | :---: |
| `contentSecurityPolicy` | `boolean \| Record<string, string[]>` | `false` |
| `crossOriginOpenerPolicy` | `string` | `'same-origin'` |
| `crossOriginResourcePolicy` | `string` | `'same-origin'` |
| `dnsPrefetchControl` | `boolean` | `true` |
| `frameguard` | `'sameorigin' \| 'deny'` | `'sameorigin'` |
| `hsts` | `boolean \| { maxAge, includeSubDomains?, preload? }` | `false` |
| `noSniff` | `boolean` | `true` |
| `referrerPolicy` | `string` | `'strict-origin-when-cross-origin'` |

### `rateLimit(options)`

| Option | Type | Default |
| :--- | :--- | :---: |
| `windowMs` | `number` (milliseconds) | `60000` |
| `max` | `number` (requests per window per IP) | `100` |
| `message` | `string` (response body on limit exceeded) | `'Too Many Requests'` |
| `statusCode` | `number` | `429` |
| `keyGenerator` | `(req) => string` | `(req) => req.ip` |
| `maxKeys` | `number` (tracked client keys cap) | `10000` |

---

## 🔁 Migration Guide

### From `helmet` + `cors` + `express-rate-limit`

```typescript
// ❌ Before — 3 packages, 3 configs, dozens of transitive deps
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';

app.use(helmet());
app.use(cors({ origin: 'https://app.example.com', credentials: true }));
app.use(rateLimit({ windowMs: 60000, max: 100 }));

// ✅ After — 1 package, 1 config, 0 runtime deps
import { secure } from '@shaonkabir8/http-guard';

app.use(secure({
  cors: { origin: 'https://app.example.com', credentials: true },
  rateLimit: { windowMs: 60000, max: 100 },
}));
```

### Need only one module?

```typescript
// Just CORS
import { cors } from '@shaonkabir8/http-guard';
app.use(cors({ origin: 'https://app.example.com', credentials: true }));

// Just headers
import { headers } from '@shaonkabir8/http-guard';
app.use(headers({ contentSecurityPolicy: true }));

// Just rate limiting
import { rateLimit } from '@shaonkabir8/http-guard';
app.use(rateLimit({ windowMs: 60000, max: 100 }));
```

### Common gotchas when migrating

- **`helmet`'s `crossOriginEmbedderPolicy`** is **not** implemented — add it manually via `res.setHeader()` if you need it.
- **`cors`'s `preflightContinue`** is **not** supported — http-guard always terminates preflights with `204`.
- **`express-rate-limit`'s external stores** are **not** supported in v1.0.0 — http-guard is process-local. See [Roadmap](#-roadmap).

---

## 🛰️ Reverse Proxy Considerations

- **`trust proxy`** must be set to the **exact number of hops**, or to the trusted proxy addresses. Trusting all proxies lets clients choose their own rate-limit key by spoofing `X-Forwarded-For`.
- **HSTS** should be terminated at a point where TLS is guaranteed.
- **CSP and CORS** decisions rely on the scheme and host the browser sees — keep them consistent across the proxy.

```typescript
// Required for accurate rate limiting behind Nginx / Cloudflare / AWS ELB
app.set('trust proxy', 1);
app.use(secure());
```

---

## 💼 Use Cases

### 1. SPA with Secure Cookie Sessions

```typescript
app.use(cors({
  origin: 'https://my-spa.com',
  credentials: true,
}));
```

### 2. Public Read-Only API (Wildcard Safe)

```typescript
app.use(cors({
  origin: true, // Echoes allowed request origin when credentials: false
  methods: ['GET', 'HEAD'],
  maxAge: 600,
}));
```

### 3. Dynamic Tenant Allowlist

```typescript
app.use(cors({
  origin: (origin) => tenantDomains.has(origin),
  credentials: true,
}));
```

### 4. API with Strict CSP and HSTS

```typescript
app.use(secure({
  cors: { origin: ['https://app.example.com'], credentials: true },
  headers: {
    contentSecurityPolicy: {
      'default-src': ["'self'"],
      'script-src': ["'self'"],
      'style-src': ["'self'"],
    },
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true,
    },
  },
  rateLimit: { windowMs: 60000, max: 100 },
}));
```

---

## ❓ FAQ

<details>
<summary><b>Does http-guard have any runtime dependencies?</b></summary>
<p><b>Zero.</b> http-guard has no runtime dependencies. Express is an optional peer dependency, and the package ships with native ESM and CommonJS builds plus complete TypeScript declarations.</p>
</details>

<details>
<summary><b>Why did my server crash at startup with ConfigurationError?</b></summary>
<p>http-guard validates every option at construction time. If you pass an invalid option key, malformed origin, or combine <code>origin: '*'</code> with <code>credentials: true</code>, it throws immediately rather than failing silently in production. This is intentional — fix the config and restart.</p>
</details>

<details>
<summary><b>Is rate limiting distributed across multiple server instances?</b></summary>
<p>Rate limiting in v1.0.0 is <b>process-local</b>, ensuring lightning-fast in-memory performance with zero external store overhead. If running a clustered environment behind a load balancer, ensure sticky sessions or use an external rate store if strict global counts across servers are required. See <a href="#-roadmap">Roadmap</a>.</p>
</details>

<details>
<summary><b>Does it support Express 5?</b></summary>
<p>Yes! http-guard is fully tested against both Express 4.18+ and Express 5, using real HTTP integration tests. The middleware relies only on the Node <code>http</code> response API, not Express-specific response methods.</p>
</details>

<details>
<summary><b>Can I use http-guard with Fastify, Koa, or raw <code>http.createServer</code>?</b></summary>
<p>Not officially in v1.0.0. Because http-guard relies only on the Node <code>http</code> response API, a framework-agnostic entry point is on the roadmap but not yet shipped.</p>
</details>

<details>
<summary><b>Why is CORS off by default?</b></summary>
<p>CORS is an <b>opt-in relaxation</b> of the same-origin policy. Enabling it silently would be a footgun — you must consciously decide which origins get access. Configure <code>cors: { origin: ... }</code> with the narrowest allowlist that works.</p>
</details>

<details>
<summary><b>Why isn't <code>X-XSS-Protection</code> emitted?</b></summary>
<p>It is deprecated by major browser vendors and can introduce vulnerabilities in older browsers. <code>Content-Security-Policy</code> is the correct modern control.</p>
</details>

<details>
<summary><b>Can I use <code>secure()</code> and <code>cors()</code> together?</b></summary>
<p>You can, but there is no reason to — they share the same underlying implementation. Pick one entry point per module.</p>
</details>

<details>
<summary><b>Does http-guard authenticate users?</b></summary>
<p><b>No.</b> http-guard is a defence-in-depth middleware for headers, CORS, and rate limiting. Authentication and authorisation remain your application's responsibility. CORS only governs which browser origins can <em>read</em> responses — any server can still send requests directly.</p>
</details>

---

## 🗺️ Roadmap

Planned for future releases (subject to community feedback):

- [ ] **Distributed rate limiting** — Redis / Upstash / DynamoDB adapters
- [ ] **Sliding-window limiter** as an alternative to fixed-window
- [ ] **Per-route rate limits** with pattern matching
- [ ] **`Permissions-Policy` header** support
- [ ] **Async `keyGenerator`** support (currently synchronous by design)
- [ ] **Framework-agnostic entry point** for Fastify, Koa, and raw `http`
- [ ] **Request ID + structured logging** integration hooks

Have an idea? [Open an issue](https://github.com/shaonkabir8/http-guard/issues) — we'd love to hear it.

---

## 🤝 Contributing

Contributions are welcome! Please read [`CONTRIBUTING.md`](./CONTRIBUTING.md) before opening a pull request.

- 🐛 **Bug reports** — open an issue with a minimal reproduction.
- 💡 **Feature requests** — open an issue describing the use case before writing code.
- 🔒 **Security issues** — please report privately via [`SECURITY.md`](./docs/security.md) rather than opening a public issue.
- 📝 **Docs improvements** — PRs to this README are always welcome.

### Development

```bash
pnpm install     # Install dependencies
pnpm test        # Run the full test suite (Express 4 + 5)
pnpm build       # Build ESM + CJS + type declarations
pnpm lint        # Lint the codebase
```

### Contributors

<a href="https://github.com/shaonkabir8/http-guard/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=shaonkabir8/http-guard" alt="Contributors" />
</a>

---

## 💖 Support & Sponsor

If `http-guard` saves you time, hardens your production apps, or replaces a bloated dependency tree — consider supporting its ongoing development. Every contribution helps keep the project **zero-dependency, well-tested, and actively maintained**.

<div align="center">

  <a href="https://www.buymeacoffee.com/shaonkabir8" target="_blank">
    <img src="https://img.shields.io/badge/☕%20Buy%20Me%20a%20Coffee-Support%20http--guard-FFDD00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=black" alt="Buy Me a Coffee" height="44" />
  </a>
  &nbsp;&nbsp;
  <a href="https://github.com/sponsors/shaonkabir8" target="_blank">
    <img src="https://img.shields.io/badge/💖%20Sponsor-GitHub%20Sponsors-EA4AAA?style=for-the-badge&logo=githubsponsors&logoColor=white" alt="Sponsor on GitHub" height="44" />
  </a>

</div>

### Other ways to support (free!)

- ⭐ **Star this repository** — helps others discover `http-guard`.
- 🐦 **Share it** with your team or on social media.
- 📝 **Write a blog post** or tutorial showing how you migrated from `helmet` + `cors` + `express-rate-limit`.
- 🐛 **Report bugs and suggest features** — great issues make great software.
- 💻 **Contribute code or docs** — see [Contributing](#-contributing).

### Sponsors

Thank you to everyone supporting this project! 💜

<p align="center">
  <i>Your name or logo could be here — <a href="https://github.com/sponsors/shaonkabir8">become a sponsor</a>.</i>
</p>

---

## 📄 License

Distributed under the **MIT License**. See [`LICENSE`](./LICENSE) for more information.

<div align="center">
  <p>Built with precision by <a href="https://github.com/shaonkabir8">Shaon Kabir</a></p>
  <p>
    <a href="https://github.com/shaonkabir8/http-guard/stargazers">⭐ Star this repo</a> •
    <a href="https://github.com/shaonkabir8/http-guard/issues">🐛 Report a bug</a> •
    <a href="https://github.com/shaonkabir8/http-guard/issues/new">💡 Request a feature</a> •
    <a href="https://www.buymeacoffee.com/shaonkabir8">☕ Buy me a coffee</a>
  </p>
</div>
