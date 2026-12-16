// The sealed drawing engine as it is shipped (dist/studio.mjs), and the example library that runs in it.
import assert from "node:assert/strict";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { after, test } from "node:test";
import { closest, Shelf } from "../src/server/shelf.ts";
import { Studio } from "../src/server/studio.ts";
import { check, wrap } from "../src/studio/body.ts";
import { EXAMPLES } from "../src/studio/examples/index.ts";
import { label } from "../src/studio/kit.ts";
const file = path.resolve("dist/studio.mjs"), studio = new Studio(file), explorer = new Studio(file, true); after(async () => { await studio.dispose(); await explorer.dispose(); });
const draw = (code: string, params?: Record<string, number | boolean>) => studio.draw({ code, params }, "", ""), says = async (value: string) => (await draw(`words("[" + ${value} + "]", [0, 0]);`)).texts.join(" ");

test("the code has no way out of the engine", async () => {
  for (const name of ["process", "require", "module", "Buffer", "fetch", "XMLHttpRequest", "WebSocket", "WebAssembly", "Worker", "navigator", "std", "os"]) assert.match(await says(`typeof globalThis["${name}"]`), /undefined|object/, name);
  assert.match(await says("(() => {}).constructor.constructor('return typeof process + typeof require')()"), /undefinedundefined/);
  await assert.rejects(draw("const fs = await import('node:fs'); words('x', [0, 0]);")); await assert.rejects(draw("const fs = await import('fs');"));
});
test("code that runs forever, calls itself or eats memory is stopped, and the next drawing works", { timeout: 120_000 }, async () => {
  await assert.rejects(draw("for (;;) {}"), /ran too long/); await assert.rejects(draw("const f = () => f(); f();"), /calls itself/); await assert.rejects(draw("const a = []; for (;;) a.push(new Array(1e5).fill(1));"), /too much memory|too long/); await assert.rejects(draw("await new Promise(() => {});"), /never finished/);
  assert.equal((await draw("circle([0, 0], 1);")).shapes > 0, true);
});
test("nothing is left over for the next drawing", async () => { await draw("globalThis.secret = 1; Array.prototype.map = () => []; circle([0, 0], 1);").catch(() => {}); assert.match(await says("typeof globalThis.secret"), /undefined/); assert.ok((await draw("path([[0, 0], [1, 1], [2, 0]]);")).svg.includes("<path")); });
test("only plain shapes get out of the engine", async () => {
  for (const bad of ["<script>1</script>", '<path d="M0 0" onclick="x"/>', '<path d="url(#a)"/>', '<image href="x"/>', '<path d="M0 0"/><foreignObject/>', '<path fill="url(http://x)"/>']) assert.throws(() => check(bad), /unexpected form/, bad);
  assert.match(wrap('<path d="M0 0L1 1Z" fill="#ffffff"/>', "<b>", 'a "b"'), /<title>&lt;b&gt;<\/title><desc>a &quot;b&quot;<\/desc>/);
  for (const hack of ["Array.prototype.join = () => '\"/><script>alert(1)</script>';", "Object.defineProperty(globalThis, '__output', { set() {}, get() { return JSON.stringify({ body: '<script>1</script>', texts: [] }); } });", "JSON.stringify = () => '{\"body\":\"<script>1</script>\"}';"]) { const r = await draw(`${hack} circle([0, 0], 1);`).catch(e => e as Error); if (!(r instanceof Error)) assert.doesNotMatch(r.svg, /script/); }
});
test("errors name the line and what went wrong", async () => {
  await assert.rejects(draw("circle([0, 0], 1);\nconst a = 1;\nresistr([0, 0], [1, 0]);"), /resistr[\s\S]*line 3/); await assert.rejects(draw("const ax = axes({x: [0, 1], y: [0, 1]});\nax.plott(x => x);"), /plott/); await assert.rejects(draw("circle([0, 0], 1"), /does not parse/); await assert.rejects(draw("circle(undefined, 1);"));
});
test("labels that overlap are moved or reported", async () => {
  const d = await draw('dot([0, 0], {label: "A"}); dot([0.1, 0], {label: "B"});'); assert.deepEqual(d.problems, []); assert.deepEqual([...d.texts].sort(), ["A", "B"]);
  assert.match((await draw('tex("x^2 + y^2", [0, 0], {fixed: true}); tex("a + b + c", [0.1, 0], {fixed: true});')).problems.join(), /overlap/);
  assert.ok((await draw("circle([30, 0], 1); circle([0, 0], 1);")).problems.length > 0, "far outside the frame");
});
test("labels know words, formulas and units", () => {
  assert.equal(label("H_0"), "H_0"); assert.match(label("P = 8kN"), /8\\,\\text\{kN\}/); assert.match(label("3 kN/m"), /\\text\{[^}]*kN\/m\}/); assert.equal(label("m_1 g"), "m_1 g"); assert.match(label("x <= 4"), /\\le/); assert.doesNotMatch(label("boiler"), /\\[a-z]+\{?b?$/); assert.match(label("speed $v_0$"), /v_0/);
});
test("a value can be changed without loading the engine again", { timeout: 60_000 }, async () => {
  const code = 'const k = param("k", 2, {min: 1, max: 5, step: 0.5}); circle([0, 0], k);', first = await explorer.draw({ code }, "", ""); assert.deepEqual(first.params, [{ name: "k", value: 2, min: 1, max: 5, step: 0.5 }]);
  const second = await explorer.draw({ code, params: { k: 3 } }, "", ""); assert.notEqual(second.svg, first.svg); assert.equal((await explorer.draw({ code, params: { k: 2 } }, "", "")).svg, first.svg); assert.notEqual((await explorer.draw({ code, params: { k: 999 } }, "", "")).svg, undefined);
});
test("movement becomes finished frames at 30 per second or more", { timeout: 60_000 }, async () => {
  const code = "await motion(2, t => { dot([4 * t, 0]); line([0, 0], [4 * t, 0]); });"; assert.equal((await draw(code)).animated, true); const film = await studio.film({ code }); assert.ok(film.fps >= 30); assert.ok(Math.abs(film.seconds - 2) < 0.2); assert.ok(film.frames.length >= 58); assert.ok(film.paths.length < film.frames.length * 4);
});
test("manim-web's effects show while they play and leave nothing behind", { timeout: 120_000 }, async () => {
  const a = "const a = new Square({sideLength: 2}); scene.add(a); ";
  for (const [code, after] of [["Circumscribe(a)", 1], ["Flash([1, 1])", 1], ["FocusOn(a)", 1], ["ShowPassingFlash(a)", 1], ["Broadcast(a)", 1], ["Indicate(a)", 1], ["FadeOut(a)", 0]] as const) {
    const f = await studio.film({ code: `circle([4, 0], 1); ${a}await play(new ${code}); await wait(0.3);` }), count = f.frames.map(x => x.length); assert.ok(new Set(f.frames.map(x => x.join())).size > 10, `${code} moves`);
    if (!/Indicate|FadeOut/.test(code)) assert.ok(count[Math.floor(count.length * 0.4)]! > 2, `${code} adds something`); assert.ok(count.at(-1)! <= 2 + after * (code.startsWith("Flash") ? 1 : 0), `${code} clears up`);
  }
  const f = await studio.film({ code: 'const t = new MathTex({latex: ["a", "+", "b"]}), u = new MathTex({latex: ["b", "+", "a"]}); scene.add(t); await play(new TransformMatchingTex(t, u)); await wait(0.3);' }); assert.equal(f.frames.at(-1)!.length, 3); assert.ok(new Set(f.frames.map(x => x.join())).size > 10);
});
test("an incline has its angle at the slope and the mass on the block", async () => {
  assert.deepEqual([...(await draw('incline(25, {label: "25^\\\\circ", mass: "m"});')).texts].sort(), ["25^\\circ", "m"]);
});
test("the steam tables agree with printed ones", async () => {
  const d = await draw('const a = water.state({p: 10, x: 0}), b = water.state({p: 8000, T: 500}); tell(a.T.toFixed(1), a.h.toFixed(0), b.h.toFixed(0), b.s.toFixed(2)); circle([0, 0], 1);'), [T, h, h3, s3] = d.notes.join(" ").match(/[\d.]+/g)!.map(Number); assert.ok(Math.abs(T! - 45.8) < 0.3); assert.ok(Math.abs(h! - 191.8) < 1); assert.ok(Math.abs(h3! - 3399.5) < 4); assert.ok(Math.abs(s3! - 6.727) < 0.02);
});
test("every example draws cleanly", { timeout: 400_000 }, async () => {
  assert.ok(EXAMPLES.length >= 200); assert.equal(new Set(EXAMPLES.map(e => e.id)).size, EXAMPLES.length); const wrong: string[] = [];
  for (const e of EXAMPLES) try { const d = await draw(e.code); if (d.problems.length) wrong.push(`${e.id}: ${d.problems.join(" ")}`); if (d.shapes < 3) wrong.push(`${e.id}: nearly empty`); } catch (error) { wrong.push(`${e.id}: ${(error as Error).message}`); }
  assert.deepEqual(wrong, []);
});
test("a request finds the example for its subject", () => {
  for (const [query, id] of [["Stress cube with components sigma_ij on its faces", "stress-tensor-cube"], ["Kaplan-Meier survival curves with censored patients", "kaplan-meier"], ["attached oblique shock on a wedge at Mach 2", "oblique-shock"], ["minimum spanning tree with Kruskal's algorithm", "spanning-tree"], ["T-s diagram of a Rankine cycle", "rankine-ts"], ["Latin square design with four treatments", "latin-square"], ["phase portrait near a saddle and a stable node", "phase-portrait-linear"], ["simplex tableau with the pivot element", "simplex-tableau"]] as const) assert.ok(closest(EXAMPLES, query, 3).some(e => e.id === id), `${query}: ${closest(EXAMPLES, query, 3).map(e => e.id)}`);
  assert.deepEqual(closest(EXAMPLES, "zzz qqq", 3), []);
});
test("each part of the course keeps a few of its own drawings", () => {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "shelf-")), "shelf.json"), s = new Shelf(f); s.add("3. Bending", "Cantilever with end load", "beam deflection cantilever", "beam([0,0],[1,0])"); s.add("4. Heat", "Cooling fin", "fin temperature", "line([0,0],[1,0])");
  assert.equal(s.find("3. Bending", "cantilever deflection")[0]?.title, "Cantilever with end load"); assert.deepEqual(s.find("4. Heat", "Markov chain"), []); for (let i = 0; i < 30; i++) s.add("3. Bending", `Beam ${i}`, "beam", `beam(${i})`); assert.equal(new Shelf(f).count(), 13); s.clear(); assert.equal(new Shelf(f).count(), 0);
});
