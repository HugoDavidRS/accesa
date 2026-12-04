// Compila la extensión: TypeScript con esbuild + archivos estáticos.
//
//   node scripts/build.mjs                    -> dist/ (Chrome y Edge)
//   node scripts/build.mjs --target=firefox   -> dist-firefox/
//   node scripts/build.mjs --watch
import { build, context } from "esbuild";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";

const watch = process.argv.includes("--watch");
const target = process.argv.find((a) => a.startsWith("--target="))?.split("=")[1] ?? "chrome";
if (!["chrome", "firefox"].includes(target)) throw new Error(`Destino desconocido: ${target}`);
const outdir = target === "firefox" ? "dist-firefox" : "dist";
const pkg = JSON.parse(await readFile("package.json", "utf8"));

await rm(outdir, { recursive: true, force: true });
await mkdir(outdir, { recursive: true });
await cp("public", outdir, { recursive: true });

// La versión del manifest sale de package.json para que nunca se desincronicen.
const manifest = JSON.parse(await readFile("public/manifest.json", "utf8"));
manifest.version = pkg.version;
if (target === "firefox") {
  manifest.browser_specific_settings = {
    gecko: { id: "accesa@hugodavidrs.github.io", strict_min_version: "128.0" },
  };
}
await writeFile(`${outdir}/manifest.json`, JSON.stringify(manifest, null, 2));

const options = {
  entryPoints: {
    "content/audit": "src/content/audit.ts",
    "popup/popup": "src/popup/popup.ts",
  },
  outdir,
  bundle: true,
  format: "iife",
  target: ["chrome120", "firefox128", "edge120"],
  minify: !watch,
  sourcemap: watch ? "inline" : false,
  legalComments: "none",
  logLevel: "info",
};

if (watch) {
  const ctx = await context(options);
  await ctx.watch();
} else {
  await build(options);
}
