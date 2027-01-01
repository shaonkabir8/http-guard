# Security model

## Threat model

`http-guard` reduces exposure to common browser-side and volumetric HTTP abuse:

- Cross-origin reads from untrusted sites (CORS).
- Clickjacking, MIME sniffing, referrer leakage and cross-origin resource abuse (headers).
- Bursts of requests from a single client (rate limiting).

It does **not** provide:

- Authentication or authorisation. CORS is a browser relaxation mechanism, not an access control.
- Distributed rate limiting. The default store is process-local.
- Protection against attacks that reach the application through allowed routes.
- Injection, XSS or CSRF defences in application code. CSP and CSRF tokens are complementary.

## Controls

**Origins.** Allowlists are canonicalised at startup. Request origins are accepted only if they already
have canonical form, which blocks backslash, userinfo, path and lookalike tricks. The literal `null`
origin is refused. Wildcards cannot be combined with credentials.

**No blind reflection.** Origins are never echoed unless an explicit allowlist or a validated
callback approves them. Requested headers are reflected only when every entry is a valid token.

**Headers.** Values are built from validated tokens only. CSP sources cannot contain `;`, `,`,
whitespace or control characters, so a source cannot inject another directive or header. Headers
already set by the application are not overwritten.

**Client identity.** The default key is Express's `req.ip`, which respects the app's `trust proxy`
setting. The middleware never parses `X-Forwarded-For` itself, so spoofed forwarding headers cannot
reset a client's bucket unless the operator has explicitly trusted the proxy.

**Memory.** The rate-limit store holds at most `maxKeys` entries. Expired windows are removed lazily.
At capacity the oldest-inserted key is evicted. This keeps memory bounded under spoofed-key floods.
The trade-off is that a heavily targeted flood can push out an active client's counter.

**Counters.** The counter stops increasing once it exceeds the limit, so it remains a small bounded
integer regardless of traffic volume.

**Time.** Windows are measured with a monotonic clock, so wall-clock changes cannot shorten or extend
a window.

## Operator responsibilities

- Configure `trust proxy` correctly when the app runs behind a load balancer.
- Enable HSTS only when serving exclusively over HTTPS.
- Tailor the CSP to the application's real script and style sources.
- Use a shared store for rate limits when running multiple instances.
