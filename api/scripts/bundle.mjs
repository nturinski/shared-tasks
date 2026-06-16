// esbuild bundler for the Azure Functions app.
//
// Produces a single self-contained `dist/index.js` (ESM) so the app can be
// deployed to Azure Functions Flex Consumption without relying on the
// node_modules layout of an npm-workspaces monorepo.
//
// - The workspace `@shared-tasks/shared` package and all pure-JS runtime
//   dependencies (pg, jose, zod, uuid, @azure/identity, @azure/functions)
//   are bundled in.
// - `@libsql/client` (native, used only by the local SQLite provider) is kept
//   external and is never imported when DATABASE_PROVIDER=postgres.
import { dirname, resolve } from "node:path";
import { access } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, "..");
const watch = process.argv.includes("--watch");

const exists = async (p) => {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
};

// During remote (Oryx) builds on Azure Functions the TypeScript sources are
// excluded from the deployment package — only the prebuilt `dist/` bundle is
// shipped. In that case there is nothing to build, so skip gracefully and let
// the platform run the already self-contained bundle.
if (!(await exists(resolve(projectRoot, "src/index.ts")))) {
  if (await exists(resolve(projectRoot, "dist/index.cjs"))) {
    console.log("esbuild: prebuilt dist/index.cjs detected, skipping build.");
    process.exit(0);
  }
  console.error("esbuild: no src/index.ts and no prebuilt dist/index.cjs found.");
  process.exit(1);
}

const { build, context } = await import("esbuild");

// Resolve TypeScript's `./foo.js` ESM specifiers to the corresponding `.ts`
// source files so esbuild can bundle directly from source.
const tsJsResolverPlugin = {
  name: "ts-js-resolver",
  setup(pluginBuild) {
    pluginBuild.onResolve({ filter: /^\.{1,2}\/.*\.js$/ }, async (args) => {
      if (args.kind === "entry-point") return undefined;
      const tsCandidate = resolve(args.resolveDir, args.path.replace(/\.js$/, ".ts"));
      try {
        await access(tsCandidate);
        return { path: tsCandidate };
      } catch {
        return undefined; // fall back to esbuild's default resolution
      }
    });
  },
};

/** @type {import('esbuild').BuildOptions} */
const options = {
  entryPoints: [resolve(projectRoot, "src/index.ts")],
  outfile: resolve(projectRoot, "dist/index.cjs"),
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "node20",
  sourcemap: true,
  // Native SQLite client (used only by the local SQLite provider) and the
  // host-injected `@azure/functions-core` must stay external. Everything else,
  // including `@azure/functions` and the workspace `shared` package, is bundled
  // so the deployment is self-contained. CommonJS output is used so that
  // `require`, `__dirname`, and `__filename` are natively available to bundled
  // dependencies — emitting ESM requires banner shims that collide with deps
  // that declare their own top-level `__dirname`.
  external: ["@libsql/client", "@azure/functions-core"],
  plugins: [tsJsResolverPlugin],
  logLevel: "info",
};

if (watch) {
  const ctx = await context(options);
  await ctx.watch();
  console.log("esbuild: watching for changes...");
} else {
  await build(options);
  console.log("esbuild: build complete -> dist/index.cjs");
}
