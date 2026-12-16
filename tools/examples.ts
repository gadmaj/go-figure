// Draw the examples through the sealed engine, as a check and to look at them. Build first, then:
//   npx tsx tools/examples.ts <out folder> [ids, comma separated, or part of a file name such as "fluids"]
import fs from "node:fs"; import path from "node:path";
import { initPng, toPng } from "../src/draw/png.ts"; import { Studio } from "../src/server/studio.ts"; import { EXAMPLES } from "../src/studio/examples/index.ts";
const [out = "examples", only = ""] = process.argv.slice(2), wanted = only.split(",").filter(Boolean); fs.mkdirSync(out, { recursive: true }); await initPng(() => fs.readFileSync("dist/assets/resvg.wasm"));
const studio = new Studio(path.resolve("dist/studio.mjs")); let bad = 0, count = 0;
for (const e of EXAMPLES) {
  if (wanted.length && !wanted.includes(e.id)) continue; count++; const started = Date.now();
  try { const d = await studio.draw({ code: e.code }, e.title, e.title); fs.writeFileSync(path.join(out, `${e.id}.png`), toPng(d.svg, 800)); if (d.problems.length || process.env.VERBOSE) console.log(e.id, `${Date.now() - started} ms`, d.problems.join(" "), d.notes.join(" | ")); if (d.problems.length) bad++; } catch (error) { bad++; console.log(e.id, "FAILED:", (error as Error).message); }
}
await studio.dispose(); console.log(`${count} examples, ${bad} with problems`);
