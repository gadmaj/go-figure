// Plays films of the drawing engine in real time and counts the frames that reach the screen. tools/films.ts makes films.json.
import type { Film } from "../../src/studio/run.ts";
import { playFilm } from "../../src/web/film.ts";
const films = await (await fetch("films.json")).json() as Record<string, Film>, out: Record<string, unknown>[] = [], next = () => new Promise<number>(r => requestAnimationFrame(r));
const gl = document.createElement("canvas").getContext("webgl2"), info = gl?.getExtension("WEBGL_debug_renderer_info"), gpu = info ? gl!.getParameter(info.UNMASKED_RENDERER_WEBGL) as string : "none";
for (const [id, film] of Object.entries(films)) {
  const host = document.createElement("div"); host.style.cssText = "position:relative;width:760px"; document.body.replaceChildren(host); let at = 0, seen = -1, drawn = 0;
  const p = playFilm(host, film, id, pos => { at = pos; }); await next(); await next(); p.seek(0); p.toggle(); const gaps: number[] = [], start = performance.now(); let last = start;
  while (performance.now() - start < Math.min(3000, film.seconds * 950)) { const now = await next(); gaps.push(now - last); last = now; const f = Math.floor(at * film.seconds * film.fps + 1e-6); if (f !== seen) { seen = f; drawn++; } } const time = (performance.now() - start) / 1000; p.dispose();
  gaps.sort((a, b) => a - b); out.push({ id, made: film.fps, fps: Math.round(drawn / time), slow: Math.round(gaps[Math.floor(gaps.length * 0.95)]!), warm: 0 });
}
const pre = document.createElement("pre"); pre.id = "o"; pre.hidden = true; pre.textContent = JSON.stringify({ gpu, out }); document.body.append(pre);
