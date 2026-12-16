import fs from "node:fs";
import { initPng, toPng } from "../src/draw/png.ts";
import { TEMPLATES } from "../src/templates/index.ts";
import { renderSvg } from "../src/templates/types.ts";
const out = process.argv[2]!;
await initPng(() => fs.readFileSync("node_modules/@resvg/resvg-wasm/index_bg.wasm"));
for (const t of TEMPLATES) fs.writeFileSync(`${out}/stills/${t.id}.png`, toPng(renderSvg(t, t.example), 760));
fs.writeFileSync(`${out}/templates.json`, JSON.stringify(TEMPLATES.map(t => ({ id: t.id, title: t.title, subject: t.subject, use: t.use, moves: !!t.seconds }))));
