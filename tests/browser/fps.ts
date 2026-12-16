// Plays every animated template in real time and counts the frames that reach the screen.
import { TEMPLATES } from "../../src/templates/index.ts";
import { createPlayer } from "../../src/web/player.ts";
const out: Record<string, unknown>[] = [], only = new URLSearchParams(location.search).get("id"), next = () => new Promise<number>(r => requestAnimationFrame(r));
const gl = document.createElement("canvas").getContext("webgl2")!, info = gl.getExtension("WEBGL_debug_renderer_info"); const gpu = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) as string : "unknown";
for (const t of TEMPLATES.filter(x => x.seconds && (!only || x.id === only))) {
  const host = document.createElement("div"); host.style.cssText = "position:relative;width:760px;height:520px"; document.body.replaceChildren(host); let drawn = 0;
  const p = createPlayer(host, t, t.example, t.still ?? 1, (_, playing) => { if (playing) drawn++; }); await next(); await next(); const opened = performance.now(); p.seek(0); const warm = performance.now() - opened; p.toggle(); await next(); drawn = 0;
  const gaps: number[] = [], start = performance.now(); let last = start; while (performance.now() - start < Math.min(3000, t.seconds! * 950)) { const now = await next(); gaps.push(now - last); last = now; } const time = (performance.now() - start) / 1000; p.dispose();
  gaps.shift(); gaps.sort((a, b) => a - b); out.push({ id: t.id, fps: Math.round(drawn / time), slow: Math.round(gaps[Math.floor(gaps.length * 0.95)]!), warm: Math.round(warm) });
}
const pre = document.createElement("pre"); pre.id = "o"; pre.hidden = true; pre.textContent = JSON.stringify({ gpu, out }); document.body.append(pre);
