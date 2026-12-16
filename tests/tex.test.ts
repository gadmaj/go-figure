import assert from "node:assert/strict";
import test from "node:test";
import { typeset, words } from "../src/draw/tex.ts";
test("accents and subscripts in plain words are simplified", () => { assert.ok(typeset(words("café Fe₃C 50% a&b #3")).width > 5); });
test("a character that cannot be drawn is an error, not a blank", () => assert.throws(() => typeset(words("中文")), /cannot be drawn/));
test("invalid TeX is an error", () => assert.throws(() => typeset("\\frac{1}"), /Invalid label/));
test("markup cannot get into a label", () => assert.ok(!/<script/.test(typeset(words("<script>alert(1)</script>")).body)));
test("thin operator bars are backed by rectangles", () => {
  const count = (tex: string) => (typeset(tex).body.match(/<rect/g) ?? []).length;
  assert.equal(count("-"), 1); assert.equal(count("\\le"), 1); assert.equal(count("\\equiv"), 3); assert.equal(count("x"), 0); assert.ok(count("=") >= 2); assert.equal(count("\\times"), 0);
});
