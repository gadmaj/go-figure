import { TEMPLATES } from "../../src/templates/index.ts";
import { createPlayer } from "../../src/web/player.ts";
const out: Record<string, unknown>[] = [];
for (const t of TEMPLATES) {
  const host = document.createElement("div"); host.style.cssText = "position:relative;width:760px;height:520px;display:inline-block"; document.body.append(host);
  try {
    const a = performance.now(), p = createPlayer(host, t, t.example, t.still ?? 1, () => {}), open = performance.now() - a, times: number[] = [];
    for (let i = 0; i <= 20 && t.seconds; i++) { const b = performance.now(); p.seek(i / 20); times.push(performance.now() - b); }
    p.seek(t.still ?? 1); const keep = new URLSearchParams(location.search).get("show") === t.id;
    const gl = host.querySelector("canvas")!; out.push({ id: t.id, open: Math.round(open), worst: Math.round(Math.max(0, ...times)), mean: Math.round(10 * times.reduce((s, x) => s + x, 0) / (times.length || 1)) / 10, w: gl.width });
    if (!keep) { p.dispose(); host.remove(); }
  } catch (e) { out.push({ id: t.id, error: String((e as Error).stack) }); host.remove(); }
}
const pre = document.createElement("pre"); pre.id = "o"; pre.hidden = true; pre.textContent = JSON.stringify(out); document.body.append(pre);
