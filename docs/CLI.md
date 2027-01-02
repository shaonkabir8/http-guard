# CLI.md --- HTTP Guard

> Command-line workflows for developing, testing, building, and
> verifying the HTTP Guard package.

## 1. Scope

This document covers the command-line workflow used to work on the HTTP
Guard repository and consume the package.

**HTTP Guard is an Express.js middleware toolkit. This document does not
define or claim that the package ships a standalone `http-guard` CLI
executable.** No command such as `http-guard init`, `http-guard scan`,
or `http-guard protect` should be advertised unless it is separately
implemented, exported, tested, and documented.

The commands below are repository and package-manager workflows. Run
only scripts that exist in the current `package.json`.

## 2. Requirements

-   Node.js 20 or newer.
-   pnpm.
-   Git.
-   A local clone of the HTTP Guard repository.

Check installed versions:

``` bash
node --version
pnpm --version
git --version
```

Use the Node.js and pnpm versions declared by the repository's
configuration when available.

## 3. Enter the Repository

``` bash
cd ~/Desktop/http-guard
```

Confirm the repository and working tree:

``` bash
pwd
git status --short --branch
git branch --show-current
```

Do not run destructive Git commands to clean a working tree unless the
changes have been reviewed and explicitly approved.

## 4. Install Dependencies

For a repository with a committed pnpm lockfile:

``` bash
pnpm install --frozen-lockfile
```

If the frozen install fails, investigate the manifest and lockfile
mismatch. Do not immediately regenerate or overwrite the lockfile
without understanding the cause.

## 5. Inspect Available Package Scripts

Before running project commands, inspect the scripts declared in
`package.json`:

``` bash
node -e "const p=require('./package.json'); console.log(JSON.stringify(p.scripts ?? {}, null, 2))"
```

The commands in the following sections are examples of common project
scripts. A command is valid only if the corresponding script exists or
is otherwise provided by the repository.

## 6. Development Checks

Run the available checks:

``` bash
pnpm typecheck
pnpm test
pnpm build
```

If the repository defines example type-checking:

``` bash
pnpm typecheck:examples
```

Do not report a missing script as a successful check. Use the actual
script name from `package.json`.

## 7. Run Tests

Run the complete test suite using the project's script:

``` bash
pnpm test
```

For a direct Vitest run, if Vitest is the configured test runner:

``` bash
pnpm exec vitest run
```

Run a focused test file:

``` bash
pnpm exec vitest run tests/unit/cors.test.ts
```

The path above is an example. Replace it with a test file that actually
exists in the repository.

For watch mode during development:

``` bash
pnpm exec vitest
```

Use watch mode locally; use a non-interactive run in CI.

## 8. Build the Package

``` bash
pnpm build
```

Inspect the generated output:

``` bash
find dist -maxdepth 2 -type f -print
```

The expected output paths must match the actual `tsup` configuration and
`package.json` exports. Do not assume a particular filename or module
layout without checking the build configuration.

## 9. Verify the Package Tarball

If the repository provides a package verification script:

``` bash
node scripts/verify-pack.mjs
```

Otherwise, inspect the package contents using pnpm:

``` bash
pnpm pack
```

Review the generated archive and confirm that it contains the intended
files:

-   Compiled JavaScript entry points.
-   TypeScript declaration files.
-   Required package metadata.
-   README and relevant documentation.
-   License file, if applicable.

Ensure that it does not contain:

-   `.env` files.
-   Access tokens or private keys.
-   Local logs and temporary files.
-   Unnecessary test fixtures.
-   Private development artifacts.

Do not publish the tarball as part of a local verification step.

## 10. Check ESM and CommonJS Consumers

The package is intended to support ESM and CommonJS. Verify the actual
export paths from `package.json` before running smoke tests.

Example ESM check, if the package exposes the root import:

``` bash
node --input-type=module -e "import('http-guard').then(m => console.log(Object.keys(m)))"
```

Example CommonJS check, if the package exposes a `require` entry:

``` bash
node -e "console.log(Object.keys(require('@shaonkabir8/http-guard')))"
```

These commands assume the package is installed or linked in the current
consumer project. For testing the local build, use a clean temporary
consumer project and the packed tarball rather than relying only on
source-level imports.

## 11. Check TypeScript Consumer Compatibility

Create or use a consumer fixture that imports the built package:

``` ts
import { secure, cors, headers, rateLimit } from '@shaonkabir8/http-guard';

void secure;
void cors;
void headers;
void rateLimit;
```

Compile the fixture using the consumer's TypeScript configuration:

``` bash
pnpm exec tsc --noEmit
```

The import names above represent the compatibility-sensitive API
surface. The consumer test must be updated if the actual public exports
differ, and must compile against the built package declarations.

## 12. Review Changes

Check whitespace errors:

``` bash
git diff --check
```

Review tracked and untracked changes:

``` bash
git status --short
git diff --stat
git diff
```

Search for old package-name references when performing a package rename.
Set `OLD_NAME` to the name being retired (for example the previous scope):

``` bash
OLD_NAME='@old-scope/http-guard'
grep -RIn --exclude-dir=node_modules --exclude-dir=dist --exclude-dir=.git \
  "$OLD_NAME" .
```

A search returning no matches is expected only if the old name is no
longer intentionally referenced. Review any match before replacing it.

## 13. Safe Rename Workflow

When changing package references, first confirm the intended old and new
names. A null-delimited search avoids common filename-splitting
problems. Set `OLD_NAME` and `NEW_NAME` before running. Escape any `.` or
`/` characters in the names first, and do not run this against repository
URLs or domains, which must keep their current values:

``` bash
OLD_NAME='@old-scope/http-guard'
NEW_NAME='@shaonkabir8/http-guard'
grep -rlZF "$OLD_NAME" \
  --exclude-dir=node_modules \
  --exclude-dir=dist \
  --exclude-dir=.git \
  . | xargs -0 -r sed -i "s#$OLD_NAME#$NEW_NAME#g"
```

Then inspect the diff and validate the package metadata:

``` bash
node -p "require('./package.json').name"
git diff --check
git diff
```

Do not run a bulk replacement without reviewing the resulting changes.
Update lockfiles using the repository's normal package-manager workflow
when required.

## 14. Suggested Local Verification Sequence

This sequence is suitable only when each referenced script exists:

``` bash
set -o pipefail

pnpm install --frozen-lockfile
pnpm typecheck
pnpm typecheck:examples
pnpm test
pnpm build
node scripts/verify-pack.mjs
git diff --check

git status --short --branch
git diff --stat
```

If one command fails, stop and investigate. Do not hide a failing test
behind a pipeline, `|| true`, or a filtered output command that masks
the original exit code.

## 15. CI Workflow

CI should run the required checks in a clean environment:

1.  Set up the supported Node.js version.
2.  Set up the declared pnpm version.
3.  Install with `pnpm install --frozen-lockfile`.
4.  Run type checking.
5.  Run tests.
6.  Build the package.
7.  Compile example and consumer fixtures.
8.  Verify ESM and CommonJS package loading.
9.  Verify the package tarball.
10. Run configured security and dependency checks.

A local green result does not mean GitHub Actions has passed. Report
local and remote CI results separately.

## 16. Release Commands --- Restricted

Versioning, publishing, and remote Git operations can affect users and
the public package.

Do not run these commands without explicit release authorization:

``` bash
git push
pnpm publish
npm publish
```

Do not force-push, rewrite shared history, or publish a package as part
of routine testing.

Before an authorized release, verify:

-   The intended package name and version.
-   Changelog and release notes.
-   Clean and reviewed working tree.
-   Successful test, typecheck, build, and package verification.
-   Green required CI checks on the release commit.
-   Correct package access and publishing configuration.

## 17. Troubleshooting

### `pnpm: command not found`

Install or enable pnpm using the project's documented setup. Confirm the
active version with:

``` bash
pnpm --version
```

### Frozen lockfile installation fails

Check whether `package.json` and `pnpm-lock.yaml` are synchronized.
Review the diff before regenerating the lockfile.

### A script is missing

Inspect `package.json` and use the script that actually exists. Do not
invent a successful result for a command that did not run.

### ESM or CommonJS import fails

Review:

-   `package.json` `type` field.
-   `exports`, `main`, and `module` fields where used.
-   Actual `dist` output.
-   Build configuration.
-   Whether the package is installed in the consumer fixture.

### TypeScript cannot find declarations

Inspect the package's `types` or conditional export declarations and
confirm that declaration files are included in the tarball.

### Tests pass locally but fail in CI

Compare Node.js and pnpm versions, operating system, environment
variables, timing assumptions, and test isolation. Reproduce the CI
command locally where possible.

## 18. Command Safety Rules

-   Inspect commands before executing them.
-   Prefer read-only inspection before mutation.
-   Do not delete files or reset changes to resolve an unexplained
    failure.
-   Do not expose secrets in terminal output, logs, or reports.
-   Do not commit, push, publish, or force-push without explicit
    authorization.
-   Do not claim a command passed unless its exit status and output were
    observed.
-   Keep repository scripts as the source of truth for supported
    workflows.

## 19. Final Rule

`CLI.md` documents the command-line workflow around the HTTP Guard
project. It does not imply that HTTP Guard includes a standalone CLI
product. Any future executable must be separately designed, implemented,
tested, added to package exports/bin metadata, and documented before
users are told it exists.
