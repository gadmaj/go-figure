import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import * as mupdf from "mupdf";
import { applySettings, nearest } from "../src/backend.ts";
import { DEFAULTS, type FigureRecord } from "../src/contract.ts";
import { builtin, problems, shortlist } from "../src/server/catalogue.ts";
import { loadLibrary, texMacros } from "../src/server/libraries.ts";
import { json, makeFigure, type Candidate, type Deps } from "../src/server/pipeline.ts";
import { rank, tokens } from "../src/server/search.ts";
import { Sources } from "../src/server/sources.ts";
import { Store } from "../src/server/store.ts";
import { crop, scan, text } from "../src/worker/pages.ts";
const temp = async (run: (dir: string) => unknown) => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gf-")); try { await run(dir); } finally { fs.rmSync(dir, { recursive: true, force: true }); } };
const PB = builtin.find(e => e.id === "pb-sn-phase-diagram")!, good = JSON.stringify({ template: PB.id, values: PB.example }), brief = { brief: "Lead-tin phase diagram", question: "Which phases are present?" }, png = new Uint8Array([1]);
/** A pipeline whose model replies are scripted. */
function rig(replies: string[], more: Partial<Deps> = {}) { const asked: { who: string; last: string }[] = [], deps: Deps = { ask: async (who, _s, messages) => { asked.push({ who, last: messages.at(-1)!.text }); const text = replies.shift(); if (text === undefined) throw new Error("No reply left."); return { text, cost: 0.01 }; }, modelName: w => w, entries: builtin, draw: async () => ({ svg: "<svg/>", png }), sources: async () => [], progress() {}, ...more }; return { asked, deps, run: (signal = new AbortController().signal) => makeFigure(brief, deps, signal) }; }

test("replies are read from fences and chatter", () => { assert.deepEqual(json('Sure {not json} ```json\n{"a": "}{", "b": {"c": 1}}\n```'), { a: "}{", b: { c: 1 } }); assert.throws(() => json("no"), /not a JSON/); });
test("a good figure takes one drawing and one check", async () => { const r = rig([good, '{"ok":true}']), out = await r.run(); assert.ok(out.ok); assert.deepEqual(out.steps.map(s => s.name), ["draw", "review"]); assert.deepEqual(r.asked.map(a => a.who), ["drawer", "reviewer"]); });
test("one round of fixes, then the stronger model corrects it", async () => { const bad = '{"ok":false,"problems":["Wrong temperature."]}', r = rig([good, bad, good, bad, good, '{"ok":true}']), out = await r.run(); assert.ok(out.ok); assert.deepEqual(out.steps.map(s => s.name), ["draw", "review", "redraw", "review", "correct", "review"]); assert.equal(r.asked[4]!.who, "reviewer"); assert.match(r.asked[2]!.last, /Wrong temperature/); });
test("a figure that never passes is not shown", async () => { const bad = '{"ok":false,"problems":["No."]}', out = await rig([good, bad, good, bad, good, bad]).run(); assert.ok(!out.ok); assert.match(out.reason, /did not pass review/); });
test("wrong values go back to the drawer with the reason", async () => { const r = rig([JSON.stringify({ template: PB.id, values: { temperature: 9999 } }), good, '{"ok":true}']), out = await r.run(); assert.ok(out.ok); assert.match(r.asked[1]!.last, /not right yet/); });
test("no fitting template gives no figure", async () => { const out = await rig(['{"template":null,"reason":"nothing fits"}']).run(); assert.ok(!out.ok); assert.match(out.reason, /nothing fits/); });
test("course pictures come first, and a rejected one falls back to a template", async () => {
  const c: Candidate = { caption: "Figure 1", text: "", file: "a.pdf", path: "/a.pdf", page: 1, kind: "diagram", png: async () => png };
  const used = await rig(['{"pick":1}', '{"ok":true}'], { sources: async () => [c] }).run(); assert.ok(used.ok && used.source === c);
  const fell = await rig(['{"pick":1}', '{"ok":false}', good, '{"ok":true}'], { sources: async () => [c] }).run(); assert.ok(fell.ok && fell.entry?.id === PB.id); const none = await rig(['{"pick":null}', good, '{"ok":true}'], { sources: async () => [c] }).run(); assert.ok(none.ok && !none.source);
});
test("parts a template cannot show go to the checker and the tutor", async () => { const r = rig([JSON.stringify({ template: PB.id, values: PB.example, left_out: ["an inset photo"] }), '{"ok":true}']), out = await r.run(); assert.ok(out.ok); assert.deepEqual(out.leftOut, ["an inset photo"]); assert.match(r.asked[1]!.last, /say these in words[\s\S]*an inset photo/); });
test("skipping stops at once", async () => { const stop = new AbortController(), r = rig([], { ask: async () => { stop.abort(); throw new Error("stopped"); } }); await assert.rejects(r.run(stop.signal)); });
test("the short list finds the right template", () => { for (const [q, id] of [["lead tin eutectic phase diagram tie line", "pb-sn-phase-diagram"], ["BCC unit cell crystal structure", "unit-cell"], ["right hand rule cross product", "right-hand-rule"], ["riemann sum rectangles under curve", "riemann-sum"]]) assert.ok(shortlist(builtin, q!).some(e => e.id === id), `${q}: ${shortlist(builtin, q!).map(e => e.id)}`); for (const e of builtin) assert.deepEqual(problems(e, e.example), [], e.id); assert.ok(problems(PB, { temperature: "hot" }).length); });
test("search ranks by shared rare words", () => { const docs = ["robot kicking a ball", "phase diagram of steel", "robot arm"].map(tokens); assert.equal(rank("photo of the robot kicking", docs)[0]!.index, 0); assert.deepEqual(rank("zebra", docs), []); });
test("thinking level falls back to one the model has", () => { assert.equal(nearest("low", ["off", "low", "high"]), "low"); assert.equal(nearest("medium", ["off", "low", "high"]), "low"); assert.equal(nearest("low", ["high"]), "high"); assert.equal(nearest("low", []), undefined); });
test("settings are checked", () => temp(dir => {
  const file = path.join(dir, "s.pdf"); fs.writeFileSync(file, "x"); assert.deepEqual(applySettings(DEFAULTS, { folders: [dir, `${dir}/`] }).folders, [dir]); assert.deepEqual(applySettings(DEFAULTS, { sheets: [file] }).sheets, [file]);
  for (const bad of [{ folders: ["relative"] }, { folders: [`${dir}/none`] }, { sheets: [dir] }, { sheets: [`${dir}/x.exe`] }, { maxSeconds: 5 }, { nope: 1 }, { drawer: {} }, { useSources: "yes" }]) assert.throws(() => applySettings(DEFAULTS, bad), Error, JSON.stringify(bad)); assert.deepEqual(applySettings(DEFAULTS, { reviewer: { provider: "a", id: "b", thinkingLevel: "high" } }).reviewer, { provider: "a", id: "b", thinkingLevel: "high" });
}));
test("figures are saved, unlocked, listed and deleted", () => temp(dir => {
  const s = new Store(dir), id = Store.newId(), r: FigureRecord = { version: 1, id, chatId: "c", createdAt: "2026-01-01", section: "S", brief: "b", title: "T", description: "D", kind: "template", answered: false, steps: [], seconds: 1, cost: null };
  s.save(r, { svg: "<svg/>", png }); s.mark(id, { answered: true }); assert.equal(s.get(id)!.answered, true); assert.deepEqual(s.view(id).picture, { svg: "<svg/>" }); assert.ok(!("brief" in s.view(id))); assert.equal(s.list().length, 1); assert.throws(() => s.remove("../x")); s.remove(id); assert.equal(s.list().length, 0);
}));
test("bundled libraries load, and text cannot add TeX commands", () => { for (const l of fs.readdirSync("libraries")) assert.ok(loadLibrary(path.resolve("libraries", l), true).manifest.templates.length); const tex = texMacros({ name: "50% \\input{/etc/passwd} #1" }); assert.doesNotMatch(tex, /[^\\]\\input\b|(^|[^\\])[%#]/); });

/** A one-page PDF with a drawing, its caption and body text. */
function sample(file: string) {
  const doc = new mupdf.PDFDocument(), font = doc.addSimpleFont(new mupdf.Font("Helvetica")), words = (y: number, s: string) => `BT /F0 12 Tf 72 ${y} Td (${s}) Tj ET`;
  const draw = [words(720, "Heat flows from hot to cold through the wall."), "2 w 150 400 m 450 400 l S 150 400 m 150 600 l S 150 420 m 250 520 l 350 560 l 440 590 l S 200 410 60 80 re S 300 410 60 120 re S", words(370, "Figure 3: Temperature in a wall"), words(300, "The next section covers convection.")].join("\n");
  doc.insertPage(-1, doc.addPage([0, 0, 612, 792], 0, { Font: { F0: font } }, draw)); fs.writeFileSync(file, doc.saveToBuffer("").asUint8Array());
}
test("diagrams in a PDF are found with their caption, and the index keeps up with the folder", () => temp(async dir => {
  const file = path.join(dir, "notes.pdf"); sample(file); const { pages, found } = scan(file); assert.equal(pages, 1); assert.equal(found.length, 1, JSON.stringify(found)); assert.match(found[0]!.caption, /Figure 3: Temperature in a wall/); assert.equal(found[0]!.kind, "diagram"); assert.ok(crop(file, 1, found[0]!.box, 600).length > 1000); assert.match(text(file).text, /convection/);
  const index = path.join(dir, "data", "sources.json"), pdf = { scan: async (f: string) => scan(f), crop: async () => png }, s = new Sources(index, pdf as never, () => {}); await s.update([dir]); assert.equal(s.read().figures, 1); fs.copyFileSync(file, path.join(dir, "copy.pdf")); await s.update([dir]); assert.equal(s.read().figures, 1, "copies count once");
  assert.equal((await s.find("temperature in a wall", true))[0]!.page, 1); assert.deepEqual(await s.find("zebra", true), []); assert.equal(new Sources(index, pdf as never, () => {}).read().figures, 1, "kept after a restart"); fs.rmSync(file); fs.rmSync(path.join(dir, "copy.pdf")); await s.update([dir]); assert.equal(s.read().figures, 0); await s.update([path.join(dir, "gone")]); assert.match(s.read().errors[0]!, /folder not found/);
}));
