// Draw every template's example, at several times, as PNGs for a visual check.
import fs from "node:fs";
import { initPng, toPng } from "../src/draw/png.ts";
import { TEMPLATES } from "../src/templates/index.ts";
import { renderSvg } from "../src/templates/types.ts";
const [out, filter = ""] = process.argv.slice(2);
fs.mkdirSync(out!, { recursive: true });
await initPng(() => fs.readFileSync("node_modules/@resvg/resvg-wasm/index_bg.wasm"));
let bad = 0;
for (const t of TEMPLATES.filter(t => t.id.includes(filter) || t.subject === filter)) for (const time of t.seconds ? [0, 0.35, t.still ?? 1] : [1]) {
  try { fs.writeFileSync(`${out}/${t.id}@${String(time).padEnd(4, "0")}.png`, toPng(renderSvg(t, t.example, time), 480)); } catch (e) { bad++; console.log(t.id, time, (e as Error).message); }
}
console.log(`${TEMPLATES.length} templates, ${bad} failures`);
