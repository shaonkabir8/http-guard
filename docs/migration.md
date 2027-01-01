# Migration guide

## From `cors` npm package

```js
// before
app.use(require("cors")({ origin: "https://example.com", credentials: true }));

// after
import { cors } from "@shaonkabir8/http-guard";
app.use(cors({ origin: "https://example.com", credentials: true }));
```

Differences to check:

- `origin: true` now means any origin, not reflection. Use a string, array or callback for
  reflection-style policies with an explicit check.
- Combining `origin: true` or `"*"` with `credentials: true` throws at startup.
- Preflight requests from disallowed origins receive no CORS allow headers.

## From `helmet`

```js
// after
import { headers } from "@shaonkabir8/http-guard";
app.use(headers({ contentSecurityPolicy: true, strictTransportSecurity: true }));
```

Differences to check:

- CSP is off by default in this package. Enable it explicitly.
- HSTS is off by default. Enable it explicitly when serving HTTPS only.
- Cross-Origin-Resource-Policy and Cross-Origin-Opener-Policy are off by default.
- `X-XSS-Protection` is not emitted.

## From `express-rate-limit`

```js
// after
import { rateLimit } from "@shaonkabir8/http-guard";
app.use(rateLimit({ windowMs: 60_000, limit: 100 }));
```

Differences to check:

- The store is process-local and fixed-window only. Sliding windows and external stores are not
  supported in v1.0.0.
- `max` is named `limit`. `standardHeaders` defaults to `true` and `legacyHeaders` to `false`.
