# Contributing

Thanks for helping improve `@shaonkabir8/http-guard`. This is a security package, so changes are held
to a high bar: every behaviour change needs a test, and every security-relevant branch needs an
explicit regression test.

## Setup

Requirements: Node.js 20 or newer and pnpm 9.

```bash
pnpm install --frozen-lockfile
```

## Development commands

| Command | Purpose |
|---|---|
| `pnpm typecheck` | Strict TypeScript check of `src/` |
| `pnpm test` | Full Vitest suite (unit, integration, security) |
| `pnpm test:coverage` | Suite with v8 coverage and enforced thresholds |
| `pnpm build` | ESM, CJS and declaration output into `dist/` |
| `pnpm typecheck:examples` | Type-checks the `examples/` directory |
| `node scripts/verify-pack.mjs` | Packs the real artifact and verifies it from a clean consumer |

## Tests

- Unit tests live in `tests/cors`, `tests/headers` and `tests/rate-limit`.
- `tests/integration` runs real HTTP servers against Express 5 and Express 4 (`express4` alias).
- `tests/security` holds regression tests for injection, spoofing, abuse and boundary conditions.
- Use the deterministic clock helper (`manualClock`) for any window-based assertion; never sleep.

A change is not complete until `pnpm typecheck`, `pnpm test:coverage`, `pnpm build` and
`node scripts/verify-pack.mjs` all pass. Do not skip, weaken or delete failing tests to get green.

## Commit conventions

Use [Conventional Commits](https://www.conventionalcommits.org/). Allowed types:
`feat`, `fix`, `refactor`, `test`, `docs`, `build`, `ci`, `chore`, `security`.

```
security(cors): reject request origins that are not in canonical form
```

## Pull requests

- Keep each PR focused on one concern.
- Describe the threat model for any change touching origins, headers or the rate-limit store.
- Update `CHANGELOG.md` under an `Unreleased` heading.
- Update the README and `docs/` when a public option changes.
- Never add a runtime dependency. Production dependencies must remain empty.

## Reporting vulnerabilities

Please do not open a public issue for security vulnerabilities. Contact the maintainer at
shaonkabir98@gmail.com with reproduction steps.
