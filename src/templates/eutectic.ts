import { Type } from "typebox";
import { COLORS, type Point } from "../draw/canvas.ts";
import { Axes } from "../draw/axes.ts";
import { words } from "../draw/tex.ts";
import { template } from "./types.ts";

// Pb-Sn landmarks: melting points 327 and 232 C, eutectic 61.9 wt% Sn at 183 C,
// solubility limits 18.3 and 97.8 wt% Sn. Curves between landmarks are schematic.
type Curve = readonly Point[];
const liquidusLeft: Curve = [[0, 327], [20, 280], [40, 235], [61.9, 183]];
const liquidusRight: Curve = [[61.9, 183], [80, 208], [100, 232]];
const solidusLeft: Curve = [[18.3, 183], [13, 240], [6, 290], [0, 327]];
const solidusRight: Curve = [[97.8, 183], [98.6, 208], [100, 232]];
const solvusLeft: Curve = [[2, 0], [4, 50], [7, 100], [11, 150], [18.3, 183]];
const solvusRight: Curve = [[99.8, 0], [99.6, 50], [99.4, 100], [99, 150], [97.8, 183]];

/** Composition on a curve at a temperature. */
export function crossing(curve: Curve, t: number): number | undefined {
  for (let i = 1; i < curve.length; i++) {
    const a = curve[i - 1]!, b = curve[i]!;
    if (t >= Math.min(a[1], b[1]) && t <= Math.max(a[1], b[1])) return a[0] + (t - a[1]) / (b[1] - a[1]) * (b[0] - a[0]);
  }
}
/** The two-phase field and tie-line ends at a point, if it is in one. */
export function tieLine(composition: number, t: number): { field: string; ends: [number, number] } | undefined {
  const pairs: [string, Curve, Curve][] = t < 183 ? [["α + β", solvusLeft, solvusRight]] : t > 183 ? [["α + L", solidusLeft, liquidusLeft], ["β + L", liquidusRight, solidusRight]] : [];
  for (const [field, left, right] of pairs) {
    const a = crossing(left, t), b = crossing(right, t);
    if (a !== undefined && b !== undefined && composition > a && composition < b) return { field, ends: [a, b] };
  }
}
const schema = Type.Object({
  temperature: Type.Number({ minimum: 1, maximum: 340, description: "Temperature of the marked alloys in C. Not 183 exactly; use 184 or 182 for just above or below." }),
  alloys: Type.Array(Type.Object({ composition: Type.Number({ minimum: 0.5, maximum: 99.5, description: "wt% Sn" }), name: Type.String({ minLength: 1, maxLength: 12 }) }), { minItems: 0, maxItems: 3 }),
  showTieLine: Type.Boolean({ description: "Draw the tie line through the first alloy." }),
  showEndValues: Type.Boolean({ description: "Label the tie-line end compositions. False when the learner must read them." }),
  showFieldLabels: Type.Boolean({ description: "Label the phase fields. False when the learner must name them." }),
  showEutectic: Type.Optional(Type.Boolean({ description: "Mark and label the eutectic point, 61.9 wt% Sn at 183 C." })),
}, { additionalProperties: false });

export const eutectic = template({
  id: "pb-sn-phase-diagram", title: "Pb–Sn phase diagram", subject: "materials", schema,
  use: "Lead-tin eutectic diagram: phases present, tie lines, lever rule, cooling, eutectic reaction.",
  example: { temperature: 150, alloys: [{ composition: 40, name: "alloy 1" }], showTieLine: true, showEndValues: true, showFieldLabels: true },
  check(v) {
    if (!v.showTieLine) return v.showEndValues ? ["showEndValues needs showTieLine."] : [];
    if (v.temperature === 183) return ["A tie line at exactly 183 C is ambiguous. Use 184 or 182."];
    if (!v.alloys[0]) return ["showTieLine needs an alloy."];
    return tieLine(v.alloys[0].composition, v.temperature) ? [] : ["The first alloy is in a single-phase field, so it has no tie line."];
  },
  describe: v => `Lead-tin phase diagram with ${v.alloys.length} marked alloy point(s) at ${v.temperature} degrees Celsius.`,
  scene(c, v) {
    const ax = new Axes(c, { min: 0, max: 100, step: 20 }, { min: 0, max: 350, step: 50 });
    ax.frame(words("Composition (wt% Sn)"), "\\text{Temperature }(^\\circ\\text{C})", words("Pb–Sn phase diagram"));
    for (const curve of [liquidusLeft, liquidusRight]) c.curve(curve.map(p => ax.at(...p)), { width: 3 });
    for (const curve of [solidusLeft, solidusRight, solvusLeft, solvusRight]) c.curve(curve.map(p => ax.at(...p)), { width: 3 }, 1);
    c.line(ax.at(18.3, 183), ax.at(97.8, 183), { width: 3 });
    if (v.showFieldLabels) for (const [tex, x, y] of [["L", 62, 285], ["\\alpha", 6, 205], ["\\alpha + L", 27, 222], ["\\beta + L", 84, 196], ["\\alpha + \\beta", 55, 75]] as const) c.label(tex, ax.at(x, y), { size: 25 });
    if (v.showFieldLabels) { c.label("\\beta", ax.at(91, 110), { size: 25 }); c.arrow([ax.at(92.5, 110)[0], ax.at(0, 110)[1]], ax.at(99.3, 110), { width: 1.5 }); }
    if (v.showEutectic) { const p = ax.at(61.9, 183); c.dot(p, 6, COLORS.yellow); c.label("61.9,\\ 183^\\circ\\text{C}", [p[0], p[1] + 22], { size: 17, color: COLORS.yellow, halo: true }); }
    const tie = v.showTieLine && v.alloys[0] ? tieLine(v.alloys[0].composition, v.temperature) : undefined;
    if (tie) {
      c.line(ax.at(tie.ends[0], v.temperature), ax.at(tie.ends[1], v.temperature), { color: COLORS.red, width: 3.5 });
      for (const end of tie.ends) {
        c.dot(ax.at(end, v.temperature), 5, COLORS.red);
        if (!v.showEndValues) continue;
        c.line(ax.at(end, v.temperature), ax.at(end, 0), { color: COLORS.red, width: 1.8, dash: [6, 6] });
        const right = end > 80, p = ax.at(end, 14);
        c.label(String(Math.round(end * 10) / 10), [p[0] + (right ? -8 : 8), p[1]], { size: 18, color: COLORS.red, anchor: right ? "end" : "start", halo: true });
      }
    }
    [COLORS.blue, COLORS.green, COLORS.yellow].forEach((color, i) => {
      const alloy = v.alloys[i];
      if (!alloy) return;
      const p = ax.at(alloy.composition, v.temperature);
      c.line(p, ax.at(alloy.composition, 0), { color, width: 1.8, dash: [2, 6] });
      c.dot(p, 7, color);
      c.label(words(alloy.name), [p[0], p[1] + 24], { size: 18, color, halo: true });
    });
  },
});
