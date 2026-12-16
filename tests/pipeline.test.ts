import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { builtin } from "../src/server/catalogue.ts";
import { choosePage, findOriginal } from "../src/server/original.ts";
import { json, makeFigure, reply, type Candidate, type Deps, type Message, type Original } from "../src/server/pipeline.ts";
import type { Drawing } from "../src/server/studio.ts";
const brief = { brief: "A block of 5 kg on a 30 degree incline with friction", question: "Which way does friction act?", hide: "the direction of friction" }, png = new Uint8Array([1]), page = new Uint8Array([2]), part = new Uint8Array([3]);
const code = (c = "circle([0, 0], 1);", head = "ALT: A block on a slope.") => `${head}\n\`\`\`js\n${c}\n\`\`\``, OK = '{"ok":true}', bad = (why: string) => JSON.stringify({ ok: false, problems: [why] });
const drawn = (more: Partial<Drawing> = {}): Drawing => ({ svg: "<svg/>", params: [], texts: [], problems: [], notes: [], animated: false, shapes: 1, ...more });
/** A pipeline whose model replies are scripted. */
function rig(replies: string[], more: Partial<Deps> = {}) {
  const asked: { who: string; system: string; messages: Message[]; last: Message }[] = [], ran: string[] = [], stages: string[] = [];
  const deps: Deps = { ask: async (who, system, messages) => { asked.push({ who, system, messages: [...messages], last: messages.at(-1)! }); const text = replies.shift(); if (text === undefined) throw new Error("No reply left."); return { text, cost: 0.01 }; }, modelName: w => w, drawerSees: true, run: async c => { ran.push(c); return drawn(); }, png: () => png, templates: builtin, libraries: [], library: async () => ({ png }), sources: async () => [], shelf: () => [], progress: s => { stages.push(s); }, ...more };
  return { asked, ran, stages, run: (signal = new AbortController().signal) => makeFigure(brief, deps, signal) };
}
const names = (o: { steps: { name: string }[] }) => o.steps.map(s => s.name);

test("replies are read from fences and chatter", () => {
  assert.deepEqual(json('Sure {not json} ```json\n{"a": "}{", "b": {"c": 1}}\n```'), { a: "}{", b: { c: 1 } }); assert.throws(() => json("no"), /not a JSON/);
  assert.deepEqual(reply(code("line([0,0],[1,1])", "**ALT:** A line.\nLEFT OUT: a photo; the scale")), { code: "line([0,0],[1,1])", alt: "A line.", leftOut: ["a photo", "the scale"] }); assert.deepEqual(reply(code("x", "ALT: y\nLEFT OUT: nothing")).leftOut, []); assert.equal(reply("ALT: cut off\n```js\ncircle([0,0],1)").code, "circle([0,0],1)"); assert.throws(() => reply("I cannot."), /no code/);
});
test("a good figure takes one drawing and one check", async () => { const r = rig([code(), OK]), out = await r.run(); assert.ok(out.ok); assert.deepEqual(names(out), ["draw", "review"]); assert.deepEqual(r.asked.map(a => a.who), ["drawer", "reviewer"]); assert.equal(out.made!.alt, "A block on a slope."); assert.match(r.asked[0]!.last.text, /Examples/, "the drawer sees related examples"); });
test("one round of fixes, then the stronger model corrects it", async () => { const no = bad("Friction points the wrong way."), r = rig([code(), no, code(), no, code(), OK]), out = await r.run(); assert.ok(out.ok); assert.deepEqual(names(out), ["draw", "review", "redraw", "review", "correct", "review"]); assert.equal(r.asked[4]!.who, "reviewer"); assert.match(r.asked[2]!.last.text, /wrong way/); });
test("a figure that never passes is not shown", async () => { const no = bad("No."), out = await rig([code(), no, code(), no, code(), no]).run(); assert.ok(!out.ok); assert.match(out.reason, /did not pass review/); });
test("code that fails goes back with the error, three times at most", async () => {
  let n = 0; const r = rig([code("a"), code("b"), OK], { run: async () => { if (!n++) throw new Error("resistr is not defined"); return drawn(); } }), out = await r.run(); assert.ok(out.ok); assert.match(r.asked[1]!.last.text, /resistr is not defined/);
  const never = rig(Array(9).fill(code()), { run: async () => { throw new Error("broken"); } }), gone = await never.run(); assert.ok(!gone.ok); assert.match(gone.reason, /broken/); assert.equal(never.asked.length, 9);
});
test("layout problems get one quick retry, then the checker decides", async () => { const r = rig([code(), code(), OK], { run: async () => drawn({ problems: ['The labels "A" and "B" overlap.'] }) }), out = await r.run(); assert.ok(out.ok); assert.deepEqual(names(out), ["draw", "redraw", "review"]); assert.match(r.asked[2]!.last.text, /automatic check[\s\S]*overlap/); });
test("parts that are not drawn go to the checker and the tutor", async () => { const r = rig([code("x", "ALT: y\nLEFT OUT: an inset photo"), OK]), out = await r.run(); assert.ok(out.ok); assert.deepEqual(out.leftOut, ["an inset photo"]); assert.match(r.asked[1]!.last.text, /say these in words[\s\S]*an inset photo/); });
test("skipping stops at once", async () => { const stop = new AbortController(), r = rig([], { ask: async () => { stop.abort(); throw new Error("stopped"); } }); await assert.rejects(r.run(stop.signal)); });
test("figures from the same part of the course are offered for rework", async () => { const r = rig([code(), OK], { shelf: () => [{ title: "Earlier incline", code: "incline(20)" }] }); await r.run(); assert.match(r.asked[0]!.last.text, /already used[\s\S]*Earlier incline[\s\S]*incline\(20\)/); });

const PLAN = JSON.stringify({ found: true, box: [0.1, 0.2, 0.6, 0.5], keep: ["5 kg block", "30 degree angle"], remove: ["the friction arrow drawn in pencil"], outline: "Block halfway up the slope.", examples: ["simply-supported-beam"], problem: "7. A 5 kg block rests on a slope. Which way does friction act?" });
const original = (): Original & { cropped: unknown[] } => { const cropped: unknown[] = []; return { cropped, ref: { file: "sheet.pdf", path: "/sheet.pdf", page: 2, caption: "Problem 7", kind: "diagram" }, where: "page 2", text: "7. A 5 kg block", photo: false, png: async () => page, crop: async b => { cropped.push(b); return part; } }; };
test("a figure from the learner's sheet is read, redrawn and compared, never shown as it is", async () => {
  const o = original(), r = rig([PLAN, code(), OK], { original: o }), out = await r.run(); assert.ok(out.ok); assert.deepEqual(names(out), ["analyse", "draw", "review"]); assert.deepEqual(r.asked.map(a => a.who), ["analyst", "drawer", "reviewer"]); assert.deepEqual(o.cropped, [[0.1, 0.2, 0.6, 0.5]]);
  assert.equal(r.asked[0]!.last.png, page); assert.match(r.asked[0]!.last.text, /A 5 kg block/); assert.equal(r.asked[1]!.last.png, part, "the drawer sees the cut-out"); assert.match(r.asked[1]!.last.text, /Must be in it:\n- 5 kg block\n- 30 degree angle\nLeave out[^\n]*\n- the friction arrow/); assert.deepEqual(r.asked[2]!.last.png, [part, png], "the checker compares both"); assert.match(r.asked[2]!.last.text, /item by item/);
  assert.equal(out.picture.png, png, "the learner gets the new drawing"); assert.match(out.problem!, /Which way does friction act/); assert.equal(out.source?.file, "sheet.pdf"); assert.ok(!out.photo); assert.ok(r.stages.includes("reading"));
});
test("a drawing model without sight gets the plan but no picture", async () => { const r = rig([PLAN, code(), OK], { original: original(), drawerSees: false }); await r.run(); assert.equal(r.asked[1]!.last.png, undefined); assert.match(r.asked[1]!.last.text, /5 kg block/); });
test("a page without the figure gives a clear reason", async () => { const out = await rig(['{"found":false}'], { original: original() }).run(); assert.ok(!out.ok); assert.match(out.reason, /has no figure for this question/); });
test("a match in the course files is redrawn, a photograph is kept, and neither can stop the drawing", async () => {
  const c = (kind: Candidate["kind"]): Candidate => ({ caption: "Figure 1", text: "", file: "a.pdf", path: "/a.pdf", page: 1, kind, png: async () => page });
  const redrawn = await rig(['{"pick":1}', PLAN, code(), OK], { sources: async () => [c("diagram")] }).run(); assert.ok(redrawn.ok); assert.equal(redrawn.picture.png, png); assert.equal(redrawn.source?.file, "a.pdf");
  const photo = await rig(['{"pick":1}', OK], { sources: async () => [c("photo")] }).run(); assert.ok(photo.ok && photo.photo); assert.equal(photo.picture.png, page);
  const fell = await rig(['{"pick":1}', bad("Wrong robot."), code(), OK], { sources: async () => [c("photo")] }).run(); assert.ok(fell.ok && fell.made && !fell.source); const lost = await rig(['{"pick":1}', "nonsense", code(), OK], { sources: async () => [c("diagram")] }).run(); assert.ok(lost.ok && lost.made); const none = await rig(['{"pick":null}', code(), OK], { sources: async () => [c("diagram")] }).run(); assert.ok(none.ok && !none.source);
});
test("the page of a problem is found by its number or its words", async () => {
  const texts = ["Problem 1 A beam", "Problem 7. A block on an incline", "Problem 17 A pump", ""]; assert.equal(choosePage(texts, "Problem 7", "block"), 2); assert.equal(choosePage(texts, "", "the pump curve"), 3); assert.throws(() => choosePage(texts, "", "zebra"), /which page/); assert.equal(choosePage([""], "", ""), 1);
  const pdf = { pages: async () => texts, crop: async () => page }; await assert.rejects(findOriginal({ file: "relative.pdf" }, "", pdf), /not found.*full path/); await assert.rejects(findOriginal({ file: "/nowhere/x.pdf" }, "", pdf), /not found/); await assert.rejects(findOriginal({ file: import.meta.filename }, "", pdf), /must be a PDF or a picture/);
});
test("a file in the course folders is found by its name", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "course-")), put = (f: string) => { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), "x"); return path.join(root, f); }, sheet = put("week 1/Problem_Sheet 3.png"), a = put("week 1/quiz.png"), b = put("week 2/quiz.png"), files = async () => [sheet, a, b], pdf = { pages: async () => [""], crop: async () => page };
  const find = async (file: string) => (await findOriginal({ file }, "", pdf, files)).ref.path; assert.equal(await find("Problem_Sheet 3.png"), sheet); assert.equal(await find("problem sheet 3"), sheet); assert.equal(await find("/wrong/place/Problem_Sheet 3.png"), sheet); assert.equal(await find("week 2/quiz.png"), b);
  await assert.rejects(find("quiz.png"), /Several files[\s\S]*week 1[\s\S]*week 2/); await assert.rejects(find("problem sheet 4.png"), /not found[\s\S]*Problem_Sheet 3\.png/); await assert.rejects(find("zebra.png"), /not found/);
});
