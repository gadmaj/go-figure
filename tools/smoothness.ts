// How often does each animated template's picture change, and how far does it jump? Run with: npx tsx tools/smoothness.ts
import { TEMPLATES } from "../src/templates/index.ts";
import { film } from "../src/templates/types.ts";
import type { Shape } from "../src/draw/canvas.ts";
const FPS = 40, sign = (s: Shape) => s.kind === "path" ? `p${s.points.length}` : `l${s.tex}`;
const rows = TEMPLATES.filter(t => t.seconds).map(t => {
  const n = Math.round(t.seconds! * FPS); const play = film(t, t.example), started = performance.now(); let before = play(0).shapes, changed = 0, jump = 0, pops = 0;
  for (let i = 1; i <= n; i++) {
    const now = play(i / n).shapes; if (JSON.stringify(now) !== JSON.stringify(before)) changed++;
    if (Math.abs(now.length - before.length) > 0) pops++; else now.forEach((s, k) => { const o = before[k]!; if (sign(s) !== sign(o)) return; const a = s.kind === "path" ? s.points : [s.at], b = o.kind === "path" ? o.points : [o.at]; a.forEach((p, j) => { jump = Math.max(jump, Math.hypot(p[0] - b[j]![0], p[1] - b[j]![1])); }); });
    before = now;
  }
  const cost = (performance.now() - started) / n;
  return { cost, id: t.id, seconds: t.seconds!, moving: changed / n, jump, pops };
}).sort((a, b) => a.moving - b.moving || b.jump - a.jump);
for (const r of rows) console.log(`${r.id.padEnd(26)} ${String(r.seconds).padStart(3)} s  moving ${(100 * r.moving).toFixed(0).padStart(3)} %  largest jump ${r.jump.toFixed(0).padStart(4)} px  shapes appear or vanish ${String(r.pops).padStart(3)}  ${r.cost.toFixed(1)} ms`);
