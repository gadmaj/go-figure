// Plays finished frames on a canvas. The frames come from the sealed engine as plain paths, so no drawing code runs here.
import type { Film } from "../studio/run.ts";
import { el } from "./dom.ts";
const WIDTH = 960, HEIGHT = 540, PAPER = "#111111";
interface Piece { path: Path2D; fill?: string; fillOpacity: number; stroke?: string; strokeOpacity: number; width: number; dash: number[] }
const pieces = (markup: string): Piece[] => [...markup.matchAll(/<path ([^>]*)\/>/g)].map(([, text]) => {
  const a = Object.fromEntries([...text!.matchAll(/([a-z-]+)="([^"]*)"/g)].map(m => [m[1], m[2]])) as Record<string, string>;
  return { path: new Path2D(a.d), fill: a.fill === "none" ? undefined : a.fill, fillOpacity: Number(a["fill-opacity"] ?? 1), stroke: a.stroke, strokeOpacity: Number(a["stroke-opacity"] ?? 1), width: Number(a["stroke-width"] ?? 1), dash: a["stroke-dasharray"]?.split(" ").map(Number) ?? [] };
});
export interface FilmPlayer { toggle(): void; seek(position: number): void; dispose(): void }
export function playFilm(container: HTMLElement, film: Film, label: string, onTime: (position: number, moving: boolean) => void): FilmPlayer {
  const doc = container.ownerDocument, win = doc.defaultView!, canvas = el(doc, "canvas", "gf-still gf-film"), c = canvas.getContext("2d")!, made: Piece[][] = []; canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", label); container.append(canvas);
  let time = film.seconds, moving = false, last = 0, frame = -1, request = 0, stale = true;
  const draw = () => {
    const i = Math.min(film.frames.length - 1, Math.max(0, Math.floor(time * film.fps + 1e-6))); if (i === frame && !stale) return; frame = i; stale = false;
    c.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0); c.globalAlpha = 1; c.fillStyle = PAPER; c.fillRect(0, 0, WIDTH, HEIGHT); c.lineCap = c.lineJoin = "round";
    for (const n of film.frames[i]!) for (const p of made[n] ??= pieces(film.paths[n]!)) {
      if (p.fill) { c.globalAlpha = p.fillOpacity; c.fillStyle = p.fill; c.fill(p.path); }
      if (p.stroke) { c.globalAlpha = p.strokeOpacity; c.strokeStyle = p.stroke; c.lineWidth = p.width; c.setLineDash(p.dash); c.stroke(p.path); }
    }
  };
  const step = (now: number) => { if (!moving) return; time += Math.min(0.1, (now - last) / 1000); last = now; if (time >= film.seconds) { time = film.seconds; moving = false; } draw(); onTime(time / film.seconds, moving); if (moving) request = win.requestAnimationFrame(step); };
  const fit = () => { const w = Math.round((container.clientWidth || WIDTH) * Math.min(2, win.devicePixelRatio || 1)); if (w && w !== canvas.width) { canvas.width = w; canvas.height = Math.round(w * HEIGHT / WIDTH); stale = true; draw(); } };
  const watch = new win.ResizeObserver(fit); watch.observe(container); fit(); draw(); onTime(1, false);
  return {
    toggle() { if (moving) { moving = false; win.cancelAnimationFrame(request); onTime(time / film.seconds, false); return; } if (time >= film.seconds - 1e-3) time = 0; moving = true; last = win.performance.now(); onTime(time / film.seconds, true); request = win.requestAnimationFrame(step); },
    seek(position) { moving = false; win.cancelAnimationFrame(request); time = Math.min(1, Math.max(0, position)) * film.seconds; draw(); onTime(position, false); },
    dispose() { moving = false; win.cancelAnimationFrame(request); watch.disconnect(); canvas.remove(); },
  };
}
