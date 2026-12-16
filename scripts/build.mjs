// Build the plugin into ./dist, ready to install or zip.
import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";
import { common } from "./bundle.mjs";
import { licences } from "./licences.mjs";
const root = path.resolve(import.meta.dirname, ".."), out = path.join(root, "dist"); process.chdir(root);
if (fs.existsSync(path.join(out, "data"))) throw new Error("dist/data exists. Move that data somewhere safe first.");
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(path.join(out, "assets"), { recursive: true });
const front = await build({ ...common, entryPoints: { main: "src/main.ts" }, outdir: out, format: "esm", platform: "browser", splitting: true, chunkNames: "assets/[name]-[hash]", metafile: true });
const back = await build({ ...common, entryPoints: ["src/backend.ts"], outfile: path.join(out, "backend.cjs"), format: "cjs", platform: "node", metafile: true });
const worker = await build({ ...common, entryPoints: ["src/worker/main.ts"], outfile: path.join(out, "worker.mjs"), format: "esm", platform: "node", metafile: true, banner: { js: 'import { createRequire as goFigureRequire } from "node:module"; const require = goFigureRequire(import.meta.url);' } });
const copy = (from, to = from) => fs.copyFileSync(from, path.join(out, to));
copy("node_modules/@resvg/resvg-wasm/index_bg.wasm", "assets/resvg.wasm"); copy("node_modules/mupdf/dist/mupdf-wasm.wasm", "mupdf-wasm.wasm");
copy("manifest.json"); copy("src/styles.css", "styles.css"); copy("README.md"); copy("CHANGELOG.md"); copy("LICENSE");
fs.cpSync("libraries", path.join(out, "libraries"), { recursive: true, filter: f => !/__pycache__/.test(f) });
fs.writeFileSync(path.join(out, "THIRD-PARTY-LICENSES.txt"), licences(root, [front, back, worker].flatMap(r => Object.keys(r.metafile.inputs))));
const files = fs.readdirSync(out, { recursive: true }).map(f => [f, fs.statSync(path.join(out, f))]).filter(([, s]) => s.isFile());
console.log(`${files.length} files, ${(files.reduce((n, [, s]) => n + s.size, 0) / 1048576).toFixed(1)} MiB. main.js ${(fs.statSync(path.join(out, "main.js")).size / 1024).toFixed(0)} KiB`);
