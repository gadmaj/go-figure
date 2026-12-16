import { build } from "esbuild";
import { common } from "../../scripts/bundle.mjs";
const [entry, outdir] = process.argv.slice(2);
const r = await build({ ...common, entryPoints: [entry], outdir, format: "esm", splitting: true, metafile: true });
for (const [f, o] of Object.entries(r.metafile.outputs).sort((a, b) => b[1].bytes - a[1].bytes).slice(0, 8)) console.log(o.bytes, f.split("/").pop());
