// Time, pass rate and cost of making figures with real models. Build the plugin first, then:
//   npx tsx tools/benchmark.ts <out folder> <drawer> <checker> [ids, or "known", "new", "sheets" or "all"]
// Models are "anthropic/claude-haiku-5-5" (uses ANTHROPIC_API_KEY) or "opencode:<provider>/<model>" (uses the opencode login).
import fs from "node:fs"; import path from "node:path";
import { initPng, toPng } from "../src/draw/png.ts";
import { builtin } from "../src/server/catalogue.ts";
import { makeFigure, type Outcome } from "../src/server/pipeline.ts";
import { Studio } from "../src/server/studio.ts";
import { caller } from "./bench/ask.ts"; import { CASES, NEW, SHEETS } from "./bench/briefs.ts";
const [out = "bench", drawerName = "anthropic/claude-haiku-5-5", checkerName = "anthropic/claude-sonnet-5-5", wanted = "all"] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
await initPng(() => fs.readFileSync("dist/assets/resvg.wasm")); const studio = new Studio(path.resolve("dist/studio.mjs")), drawer = caller(drawerName), checker = caller(checkerName), LEVEL = { drawer: process.env.DRAWER_THINKING ?? "low", reviewer: "medium", analyst: "high" };
const sets = { known: CASES, new: NEW, sheets: SHEETS, all: [...CASES, ...NEW, ...SHEETS] }, list = sets[wanted as "all"] ?? sets.all.filter(c => wanted.split(",").includes(c.id)), rows: Record<string, unknown>[] = []; let at = 0;
const one = async () => { while (at < list.length) {
  const c = list[at++]!, started = Date.now(), tries: string[] = []; let r: Outcome, firstRun: boolean | undefined;
  try { r = await makeFigure(c, { ask: (who, system, messages, signal) => (who === "drawer" ? drawer : checker).call(system, messages, LEVEL[who], signal).then(x => { if (who !== "analyst" && /```/.test(x.text)) tries.push(x.text); return x; }), modelName: who => (who === "drawer" ? drawer : checker).name, drawerSees: drawer.sees, run: async (code, title, alt) => { try { const d = await studio.draw({ code }, title, alt); firstRun ??= true; return d; } catch (e) { firstRun ??= false; throw e; } }, ...(c.sheet ? { original: { ref: { file: "problems.pdf", path: "problems.pdf", page: 1, caption: "", kind: "diagram" as const }, where: "a page of the learner's problem sheet", photo: false, png: async () => fs.readFileSync(`tools/bench/sheets/${c.sheet}.png`), crop: async () => fs.readFileSync(`tools/bench/sheets/${c.sheet}.png`) } } : {}), png: svg => toPng(svg), templates: builtin, libraries: [], library: () => { throw new Error("none"); }, sources: async () => [], shelf: () => [], progress() {} }, AbortSignal.timeout(180_000)); }
  catch (e) { r = { ok: false, reason: (e as Error).message, steps: [] }; }
  if (r.ok) fs.writeFileSync(path.join(out, `${c.id}.png`), r.picture.png); fs.writeFileSync(path.join(out, `${c.id}.txt`), tries.join("\n\n==========\n\n"));
  const row = { id: c.id, field: c.field, ok: r.ok, reason: r.ok ? "" : r.reason, seconds: (Date.now() - started) / 1000, firstRun, steps: r.steps, notes: r.ok ? r.made?.drawing.notes : [] }; rows.push(row);
  console.log(`${c.id.padEnd(16)} ${r.ok ? "figure" : "none  "} ${row.seconds.toFixed(1).padStart(5)} s  ${r.steps.map(s => `${s.name} ${s.seconds.toFixed(1)}`).join(", ")}${r.ok ? "" : `  ${r.reason.slice(0, 200)}`}`); for (const s of r.steps) if (s.note && s.note !== "approved") console.log(`    ${s.name}: ${s.note.slice(0, 260)}`);
} };
await Promise.all(Array.from({ length: 4 }, one)); await studio.dispose();
const times = rows.map(r => r.seconds as number).sort((a, b) => a - b), good = rows.filter(r => r.ok).length, spent = drawer.spent + checker.spent;
fs.writeFileSync(path.join(out, "results.json"), JSON.stringify({ drawer: drawer.name, checker: checker.name, rows, spent, tokens: { drawer: drawer.tokens, checker: checker.tokens } }, null, 2));
console.log(`${good}/${rows.length} figures, code ran first time ${rows.filter(r => r.firstRun).length}/${rows.length}, approved first time ${rows.filter(r => r.ok && (r.steps as { name: string }[]).filter(x => x.name !== "analyse").length === 2).length}, median ${times[times.length >> 1]?.toFixed(1)} s, longest ${times.at(-1)?.toFixed(1)} s, $${spent.toFixed(3)} ($${(spent / Math.max(1, rows.length)).toFixed(4)} each), drawer tokens per call ${Math.round(drawer.tokens.input / Math.max(1, drawer.tokens.calls))} in, ${Math.round(drawer.tokens.output / Math.max(1, drawer.tokens.calls))} out`);
