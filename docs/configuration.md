# Configuration reference

Every option below is validated at construction time. Invalid values throw `ConfigurationError`.

## secure(options?)

| Key | Type | Default |
|---|---|---|
| `cors` | `CorsOptions \| boolean` | CORS with no origins (effectively off) |
| `headers` | `HeadersOptions \| boolean` | enabled with defaults |
| `rateLimit` | `RateLimitOptions \| boolean` | enabled: 100 requests / 60 s |

`false` disables a module. `true` or `undefined` enables it with defaults.

## cors(options?)

| Option | Type | Default | Notes |
|---|---|---|---|
| `origin` | `boolean \| string \| string[] \| (origin, req) => boolean` | `false` | `false` disables. `true` or `"*"` allows any origin and cannot be combined with `credentials`. |
| `credentials` | `boolean` | `false` | Sends `Access-Control-Allow-Credentials: true`. |
| `methods` | `string[]` | `GET, HEAD, PUT, PATCH, POST, DELETE` | Validated tokens. Normalised to upper case. |
| `allowedHeaders` | `string[]` | reflect request | Explicit list avoids reflection. |
| `exposedHeaders` | `string[]` | `[]` | Sent on non-preflight responses. |
| `maxAge` | `number` | unset | Seconds, 0–86400. Browsers may cap it lower. |
| `optionsSuccessStatus` | `200 \| 204` | `204` | Status for answered preflights. |

Origin rules: must be `scheme://host[:port]` over http or https. Paths, queries, fragments,
credentials, `null` and duplicates are rejected. Origin callbacks must return a boolean synchronously.

## headers(options?)

| Option | Type | Default |
|---|---|---|
| `contentSecurityPolicy` | `boolean \| { directives, useDefaults, reportOnly }` | `false` |
| `strictTransportSecurity` | `boolean \| { maxAge, includeSubDomains, preload }` | `false` |
| `xContentTypeOptions` | `boolean` | `true` |
| `xFrameOptions` | `"DENY" \| "SAMEORIGIN" \| false` | `"SAMEORIGIN"` |
| `referrerPolicy` | standard value \| `false` | `"strict-origin-when-cross-origin"` |
| `crossOriginResourcePolicy` | `"same-origin" \| "same-site" \| "cross-origin" \| false` | `false` |
| `crossOriginOpenerPolicy` | `"same-origin" \| "same-origin-allow-popups" \| "unsafe-none" \| false` | `false` |

### Content-Security-Policy

`contentSecurityPolicy: true` applies this baseline:

```
default-src 'self'; base-uri 'self'; font-src 'self' https: data:; form-action 'self';
frame-ancestors 'self'; img-src 'self' data:; object-src 'none'; script-src 'self';
script-src-attr 'none'; style-src 'self' https: 'unsafe-inline'
```

Custom `directives` merge over the baseline by default. Use `useDefaults: false` to replace it.
Names may be camelCase (`scriptSrc`) or kebab-case. Each source must be a printable token with no
`;`, `,` or whitespace.

### Strict-Transport-Security

`strictTransportSecurity: true` emits `max-age=15552000`. Enable it only when the deployment is
served exclusively over HTTPS. `preload` requires `includeSubDomains` and `maxAge >= 31536000`.

## rateLimit(options?)

| Option | Type | Default | Notes |
|---|---|---|---|
| `windowMs` | integer 1…2147483647 | `60000` | Fixed window length. |
| `limit` | integer 1…2147483647 | `100` | Requests allowed per window. |
| `keyGenerator` | `(req) => string` | `req.ip` | Must return a non-empty string of at most 512 printable characters. |
| `skip` | `(req) => boolean` | none | Requests returning `true` are not counted. |
| `standardHeaders` | `boolean` | `true` | `RateLimit-Limit`, `-Remaining`, `-Reset`. |
| `legacyHeaders` | `boolean` | `false` | `X-RateLimit-*`. |
| `message` | string, 1–1024 chars | `"Too many requests, please try again later."` | Response body on rejection. |
| `statusCode` | integer 400–599 | `429` | Rejection status. |
| `maxKeys` | integer 1–1000000 | `10000` | Memory bound for distinct client keys. |
