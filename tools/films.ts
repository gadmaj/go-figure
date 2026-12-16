// Make films for tests/browser/film.ts: npx tsx tools/films.ts <films.json>
import fs from "node:fs"; import path from "node:path"; import { Studio } from "../src/server/studio.ts"; import { EXAMPLES } from "../src/studio/examples/index.ts";
const MADE: Record<string, string> = {
  "travelling wave": 'await motion(4, t => { const ax = axes({x: [0, 10, 2], y: [-1.5, 1.5]}); ax.plot(x => sin(2 * x - 8 * t * PI), {color: "blue"}); ax.dot(5, sin(10 - 8 * t * PI)); });',
  "turning surface": 'await motion(3, t => { const s = space({azimuth: 20 + 60 * t, elevation: 25, scale: 1.2}); s.axes(2.6); s.graph((x, y) => sin(x) * cos(y), {x: [-2, 2], y: [-2, 2], nu: 14, nv: 14}); });',
  "phase plane": 'const F = (x, y) => [y, -x - 0.3 * y]; const run = ode((t, [x, y]) => F(x, y), [3, 2], [0, 12]); const ax = plane(5); ax.field(F, {normal: true, nx: 17, color: "muted", opacity: 0.5}); await motion(4, t => { const n = max(2, Math.round(t * run.length)); ax.curve(run.slice(0, n).map(r => r.y), {color: "yellow"}); ax.dot(...run[n - 1].y, {color: "red"}); });',
  "manim-web animation": 'const a = circle([-3, 0], 1.2, {color: "blue", fill: "blue"}), b = rect([2, 0], 2, 2, {color: "yellow"}); await play(new Create(a)); await play(new FadeIn(b)); await play(a.animate.shift([2, 1, 0]));',
};
const studio = new Studio(path.resolve("dist/studio.mjs")), films: Record<string, unknown> = {};
for (const [id, code] of [...EXAMPLES.filter(e => /await (motion|play)\(/.test(e.code)).map(e => [e.id, e.code] as const), ...Object.entries(MADE)]) try { const start = Date.now(), film = await studio.film({ code }); films[id] = film; console.log(`${id}: ${film.seconds.toFixed(1)} s at ${film.fps} fps, ${film.paths.length} paths, made in ${((Date.now() - start) / 1000).toFixed(1)} s`); } catch (e) { console.log(`${id}: ${(e as Error).message}`); }
await studio.dispose(); fs.writeFileSync(process.argv[2] ?? "films.json", JSON.stringify(films));
