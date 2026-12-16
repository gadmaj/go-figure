// Pictures and data for the gallery. The examples are drawn by the built engine, so build first.
import fs from "node:fs"; import path from "node:path";
import { initPng, toPng } from "../src/draw/png.ts";
import { Studio } from "../src/server/studio.ts";
import { EXAMPLES } from "../src/studio/examples/index.ts";
import { TEMPLATES } from "../src/templates/index.ts";
import { renderSvg } from "../src/templates/types.ts";
const out = process.argv[2]!;
const PLACE: Record<string, string> = { "damped-oscillation": "mechanics", "simply-supported-beam": "mechanics", "feedback-loop": "electrical", "cylinder-potential-flow": "fluids", "markov-chain": "statistics", "surface-gradient": "calculus" };
const groups = new Map<string, string>(); for (const g of ["mechanics", "fluids", "thermal", "electrical", "calculus", "equations", "decisions", "statistics", "further"]) for (const e of (await import(`../src/studio/examples/${g}.ts`))[g] as { id: string }[]) groups.set(e.id, g);
await initPng(() => fs.readFileSync("node_modules/@resvg/resvg-wasm/index_bg.wasm"));
for (const t of TEMPLATES) fs.writeFileSync(`${out}/stills/${t.id}.png`, toPng(renderSvg(t, t.example), 760));
fs.writeFileSync(`${out}/templates.json`, JSON.stringify(TEMPLATES.map(t => ({ id: t.id, title: t.title, subject: t.subject, use: t.use, moves: !!t.seconds }))));
const studio = new Studio(path.resolve("dist/studio.mjs")), list: unknown[] = []; fs.mkdirSync(`${out}/films`, { recursive: true });
for (const e of EXAMPLES) {
  const d = await studio.draw({ code: e.code }, e.title, e.title); if (d.problems.length) throw new Error(`${e.id}: ${d.problems.join(" ")}`); fs.writeFileSync(`${out}/stills/x-${e.id}.png`, toPng(d.svg, 800));
  if (d.animated) fs.writeFileSync(`${out}/films/${e.id}.json`, JSON.stringify(await studio.film({ code: e.code })));
  list.push({ id: `x-${e.id}`, title: e.title, subject: PLACE[e.id] ?? groups.get(e.id), use: "", words: e.topics, moves: d.animated, code: e.code });
}
await studio.dispose(); fs.writeFileSync(`${out}/examples.json`, JSON.stringify(list));
