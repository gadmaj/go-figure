import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { Check } from "typebox/schema";
import { initPng, toPng } from "../src/draw/png.ts";
import { TEMPLATES } from "../src/templates/index.ts";
import { render, type Template } from "../src/templates/types.ts";
import { mutate, sample, seeded } from "./sample.ts";

await initPng(() => fs.readFileSync("node_modules/@resvg/resvg-wasm/index_bg.wasm"));
const times = (t: Template) => t.seconds ? [0, 0.37, t.still ?? 1, 1] : [1];
test("template ids are unique", () => assert.equal(new Set(TEMPLATES.map(t => t.id)).size, TEMPLATES.length));
for (const t of TEMPLATES) test(t.id, () => {
  assert.ok(Check(t.schema, t.example), "example does not match the schema");
  assert.deepEqual(t.check?.(t.example as never) ?? [], []);
  const random = seeded(t.id); let kept = 0;
  for (let i = 0; i < 400 && kept < 40; i++) {
    const values = kept === 0 ? t.example : i % 2 ? sample(t.schema, random) : mutate(t.schema, t.example, random);
    assert.ok(Check(t.schema, values), `the sampler made invalid values ${JSON.stringify(values)}`);
    if (t.check?.(values as never).length) continue;
    kept++;
    for (const time of times(t)) {
      const where = `${JSON.stringify(values)} at ${time}`;
      let canvas; try { canvas = render(t, values, time); } catch (error) { if (t.id === "equation-highlight" && /Invalid label|cannot be drawn/.test((error as Error).message)) continue; throw new Error(`${where}: ${(error as Error).message}`); }
      const out = canvas.overflow(); assert.ok(out <= 14, `${out.toFixed(0)} px outside the figure: ${where}`);
      const svg = canvas.toSvg(t.title, t.describe(values as never));
      assert.ok(!/<text|NaN|undefined/.test(svg), `unsafe SVG: ${where}`);
      if (kept === 1) assert.ok(toPng(svg, 200).length > 500);
    }
  }
  assert.ok(kept >= 3, `only ${kept} random inputs passed check()`);
});
