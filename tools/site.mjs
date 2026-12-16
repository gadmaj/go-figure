// Build the template gallery into ./site-dist. Run with: npm run site
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { build } from "esbuild";
import { common } from "../scripts/bundle.mjs";
import { licences } from "../scripts/licences.mjs";
const out = "site-dist"; fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(`${out}/stills`, { recursive: true });
const r = await build({ ...common, entryPoints: ["site/gallery.ts"], outdir: out, format: "esm", splitting: true, chunkNames: "js/[name]-[hash]", metafile: true });
execFileSync("npx", ["tsx", "tools/stills.ts", out], { stdio: "inherit" });
execFileSync("npx", ["tsx", "tools/notes.ts", `${out}/notes.json`], { stdio: "inherit" });
fs.copyFileSync("site/index.html", `${out}/index.html`); fs.writeFileSync(`${out}/site.css`, fs.readFileSync("site/site.css", "utf8") + fs.readFileSync("src/styles.css", "utf8").split("\n").filter(l => /^\.gf-(note-figure|pt|el|gap|alkali|nonmetal)/.test(l)).join("\n"));
fs.copyFileSync("LICENSE", `${out}/LICENSE.txt`); fs.writeFileSync(`${out}/.nojekyll`, ""); fs.writeFileSync(`${out}/THIRD-PARTY-LICENSES.txt`, licences(process.cwd(), Object.keys(r.metafile.inputs)));
