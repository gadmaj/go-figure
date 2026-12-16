import assert from "node:assert/strict";
import { test } from "node:test";
import { TEMPLATES } from "../src/templates/index.ts";
import { film, render } from "../src/templates/types.ts";
import { blend, match } from "../src/draw/tween.ts";
import { Canvas, type Point } from "../src/draw/canvas.ts";
test("films of stepped figures start, rest and end on the real figure", () => {
  const stepped = TEMPLATES.filter(t => t.stepped); assert.ok(stepped.length > 8);
  for (const t of stepped) { const play = film(t, t.example); for (const at of [0, 1]) assert.deepEqual(play(at).shapes, render(t, t.example, at).shapes, `${t.id} at ${at}`); const frames = Array.from({ length: 201 }, (_, i) => JSON.stringify(play(i / 200).shapes)), moving = frames.filter((f, i) => i && f !== frames[i - 1]).length; assert.ok(moving > 40, `${t.id} moves on only ${moving} of 200 frames`); for (let i = 0; i <= 200; i++) for (const s of play(i / 200).shapes) for (const p of s.kind === "path" ? s.points : [s.at]) assert.ok(Number.isFinite(p[0]) && Number.isFinite(p[1]), t.id); }
});
test("a moved shape glides, a kept one stays and a new one fades in", () => {
  const a = new Canvas(), b = new Canvas(), box = (c: Canvas, x: number) => c.rect(x, 0, 10, 10, { fill: "#ff0000", fillOpacity: 1 }); a.line([0, 50], [9, 50]); box(a, 0); a.label("7", [0, 0]); b.line([0, 50], [9, 50]); box(b, 100); b.label("7", [40, 0]); b.dot([300, 300], 5);
  const mid = blend(a.shapes, b.shapes, 0.5); assert.equal(mid.length, 4); assert.deepEqual(mid[0], b.shapes[0]); assert.equal(((mid[1] as { points: Point[] }).points)[0]![0], 50); assert.equal((mid[2] as { at: Point }).at[0], 20); assert.equal((mid[3] as { fillOpacity: number }).fillOpacity, 0.5); assert.equal(match(a.shapes, b.shapes).size, 3);
});
