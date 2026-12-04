// Compila la extensión en dist/: TypeScript con esbuild + archivos estáticos.
import { build, context } from "esbuild";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";

const watch = process.argv.includes("--watch");
const pkg = JSON.parse(await readFile("package.json", "utf8"));

await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });
await cp("public", "dist", { recursive: true });

// La versión del manifest sale de package.json para que nunca se desincronicen.
const manifest = JSON.parse(await readFile("public/manifest.json", "utf8"));
manifest.version = pkg.version;
await writeFile("dist/manifest.json", JSON.stringify(manifest, null, 2));

const options = {
  entryPoints: {
    "content/audit": "src/content/audit.ts",
    "popup/popup": "src/popup/popup.ts",
  },
  outdir: "dist",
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
