// Verifies the PACKED artifact, not the source tree: contents, zero runtime deps,
// ESM + CJS loading, and TypeScript declaration consumption from a clean project.
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const run = (cmd, args, cwd = root) =>
  execFileSync(cmd, args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const step = (msg) => console.log(`\n== ${msg}`);

step("build");
run("pnpm", ["build"]);

step("runtime dependency audit");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
if (pkg.dependencies && Object.keys(pkg.dependencies).length > 0) {
  throw new Error(`runtime dependencies must be empty, found: ${Object.keys(pkg.dependencies)}`);
}
console.log("dependencies: none (zero runtime dependencies)");

step("npm pack --dry-run contents");
const dry = JSON.parse(run("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"]));
const files = dry[0].files.map((f) => f.path);
console.log(files.join("\n"));
for (const required of ["dist/index.js", "dist/index.cjs", "dist/index.d.ts", "README.md", "LICENSE", "CHANGELOG.md", "package.json"]) {
  if (!files.includes(required)) throw new Error(`missing from package: ${required}`);
}
for (const forbidden of files.filter((f) => /^(src|tests|examples|scripts|docs|\.github)\//.test(f))) {
  throw new Error(`source/dev file leaked into package: ${forbidden}`);
}

step("pack tarball");
const packDir = mkdtempSync(join(tmpdir(), "hg-pack-"));
const tgzName = run("npm", ["pack", "--pack-destination", packDir, "--json", "--ignore-scripts"]);
const tgz = join(packDir, JSON.parse(tgzName)[0].filename);
console.log("tarball:", tgz);

step("install packed tarball into a clean consumer");
const consumer = mkdtempSync(join(tmpdir(), "hg-consumer-"));
writeFileSync(join(consumer, "package.json"), JSON.stringify({ name: "consumer", private: true, type: "module" }));
run("npm", ["install", "--silent", tgz, "express@5", "@types/express@5", "typescript@5"], consumer);

step("ESM import smoke");
writeFileSync(
  join(consumer, "esm.mjs"),
  `import { secure, cors, headers, rateLimit } from "@shaonkabir8/http-guard";
if ([secure, cors, headers, rateLimit].some((f) => typeof f !== "function")) throw new Error("esm exports");
console.log("esm ok");`,
);
console.log(run("node", ["esm.mjs"], consumer).trim());

step("CommonJS require smoke");
writeFileSync(
  join(consumer, "cjs.cjs"),
  `const { secure, cors, headers, rateLimit } = require("@shaonkabir8/http-guard");
if ([secure, cors, headers, rateLimit].some((f) => typeof f !== "function")) throw new Error("cjs exports");
console.log("cjs ok");`,
);
console.log(run("node", ["cjs.cjs"], consumer).trim());

step("TypeScript declaration consumption (strict, compiled against the packed .d.ts)");
writeFileSync(
  join(consumer, "consumer.ts"),
  `import express from "express";
import { secure, cors, headers, rateLimit } from "@shaonkabir8/http-guard";
import type { SecureOptions, CorsOptions, HeadersOptions, RateLimitOptions } from "@shaonkabir8/http-guard";
import type { Request } from "express";

const app = express();
const opts: SecureOptions = {
  cors: { origin: ["https://example.com"], credentials: true, methods: ["GET", "POST"] },
  headers: { contentSecurityPolicy: true, referrerPolicy: "strict-origin-when-cross-origin" },
  rateLimit: { windowMs: 60_000, limit: 100, keyGenerator: (req: Request) => req.ip ?? "x", skip: () => false },
};
app.use(secure(opts));
app.use(cors({ origin: (o: string) => o.endsWith(".example.com") } satisfies CorsOptions));
app.use(headers({ xFrameOptions: "DENY" } satisfies HeadersOptions));
app.use(rateLimit({ limit: 10 } satisfies RateLimitOptions));
app.use(secure());
app.use(secure({ cors: false, headers: false, rateLimit: false }));
export default app;
`,
);
writeFileSync(
  join(consumer, "tsconfig.json"),
  JSON.stringify({
    compilerOptions: {
      target: "ES2022", module: "NodeNext", moduleResolution: "NodeNext", strict: true,
      noEmit: true, skipLibCheck: false, types: ["node"],
    },
    files: ["consumer.ts"],
  }),
);
run("npm", ["install", "--silent", "@types/node@20"], consumer);
run(join(consumer, "node_modules/.bin/tsc"), ["-p", "tsconfig.json"], consumer);
console.log("consumer.ts type-checks against the packed declarations");

step("cleanup");
rmSync(packDir, { recursive: true, force: true });
rmSync(consumer, { recursive: true, force: true });
console.log("\nPACKAGE VERIFICATION PASSED");
