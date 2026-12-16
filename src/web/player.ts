import * as THREE from "three";
import { Animation, Mobject, Scene, linear } from "manim-web";
import { COLORS, type Canvas } from "../draw/canvas.ts";
import { film, render, type Template } from "../templates/types.ts";
import { triangles } from "./frame.ts";

const UNIT = 54; // figure pixels per manim unit
/** A whole figure as one manim-web object, so surfaces with a thousand faces stay smooth. */
class Figure extends Mobject {
  canvas!: Canvas;
  private mesh?: THREE.Mesh;
  constructor(readonly template: Template, public values: unknown, private readonly labels: (canvas: Canvas) => void) { super(); this.show(template.still ?? 1, true); }
  private film?: (t: number) => Canvas;
  /** Still frames are exact. Playing uses the film, made once per set of values. */
  set(values: unknown) { this.values = values; this.film = undefined; }
  show(t: number, still = false) {
    this.canvas = still ? render(this.template, this.values, t) : (this.film ??= film(this.template, this.values))(t);
    if (this.mesh) this.fill(this.mesh.geometry);
    this.labels(this.canvas);
    this._markDirty();
  }
  private fill(geometry: THREE.BufferGeometry) {
    const { position, color } = triangles(this.canvas.shapes, this.canvas.width, this.canvas.height, UNIT), size = position.length / 3, old = geometry.getAttribute("position");
    if (!old || old.count < size) { geometry.dispose(); geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(Math.ceil(Math.max(size, 3) * 1.5) * 3), 3).setUsage(THREE.DynamicDrawUsage)); geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(Math.ceil(Math.max(size, 3) * 1.5) * 4), 4).setUsage(THREE.DynamicDrawUsage)); }
    for (const [name, data] of [["position", position], ["color", color]] as const) { const a = geometry.getAttribute(name) as THREE.BufferAttribute; (a.array as Float32Array).set(data); a.needsUpdate = true; }
    geometry.setDrawRange(0, size);
  }
  protected override _createThreeObject() {
    const material = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), material); this.mesh.frustumCulled = false; this.fill(this.mesh.geometry); return this.mesh;
  }
  override copy() { return new Figure(this.template, this.values, () => {}); }
  override normalizeTransform() { return this; }
  override dispose() { this.mesh?.geometry.dispose(); (this.mesh?.material as THREE.Material | undefined)?.dispose(); super.dispose(); }
}
class Run extends Animation<Figure> { override interpolate(alpha: number) { this.mobject.show(alpha); } }

export interface Player { toggle(): void; seek(t: number): void; /** Redraw with other values. Throws, keeping the old ones, when they cannot be drawn. */ update(values: unknown): void; dispose(): void }
/** Play a template in `host`. Labels go to an SVG layer above the drawing so text stays sharp. */
export function createPlayer(host: HTMLElement, template: Template, values: unknown, start: number, onTime: (t: number, playing: boolean) => void): Player {
  const doc = host.ownerDocument, stage = doc.createElement("div"), text = doc.createElement("div"); stage.className = "gf-stage"; text.className = "gf-labels"; host.append(stage, text);
  // Labels are drawn once and then only moved. At rest they sit on whole pixels, which keeps the text sharp.
  let shelf = new Map<string, HTMLElement[]>(), zoom = text.clientWidth / 760 || 1, moving = false;
  const labels = (canvas: Canvas) => {
    const next = new Map<string, HTMLElement[]>(), dots = doc.defaultView?.devicePixelRatio || 1, u = (v: number) => `${(v * zoom).toFixed(2)}px`, snap = (v: number) => moving ? u(v) : `${Math.round(v * zoom * dots) / dots}px`;
    for (const tag of canvas.tags()) {
      let e = shelf.get(tag.key)?.shift(); if (!e) { e = doc.createElement("div"); e.innerHTML = tag.svg(); text.append(e); }
      if (e.dataset.zoom !== String(zoom)) { e.dataset.zoom = String(zoom); e.style.width = u(tag.width); e.style.height = u(tag.height); e.style.transformOrigin = `${u(tag.pivot[0])} ${u(tag.pivot[1])}`; }
      const at = `translate(${snap(tag.x)},${snap(tag.y)})${tag.rotate ? ` rotate(${tag.rotate}deg)` : ""}`; if (e.style.transform !== at) { e.style.transform = at; } const layer = moving ? "transform" : ""; if (e.style.willChange !== layer) e.style.willChange = layer; if (e.dataset.look !== `${tag.color}${tag.opacity}`) { e.dataset.look = `${tag.color}${tag.opacity}`; e.style.color = tag.color; e.style.opacity = String(tag.opacity); }
      next.set(tag.key, [...next.get(tag.key) ?? [], e]);
    }
    for (const left of shelf.values()) for (const e of left) e.remove(); shelf = next;
  };
  const figure = new Figure(template, values, labels), { width, height } = figure.canvas;
  const scene = new Scene(stage, { width, height, frameWidth: width / UNIT, frameHeight: height / UNIT, backgroundColor: COLORS.paper, pixelRatio: 2, antialias: true, autoRender: false });
  scene.add(figure);
  const sizes = new ResizeObserver(() => { const next = text.clientWidth / width || 1; if (Math.abs(next - zoom) > 1e-4) { zoom = next; labels(figure.canvas); } }); sizes.observe(text);
  let time = start, playing = false, previous = 0, frame = 0, disposed = false;
  const seconds = template.seconds ?? 1, run = new Run(figure, { duration: seconds, rateFunc: linear });
  const draw = (still = false) => { if (still) figure.show(time, true); else run.interpolateAt(time); scene.render(); onTime(time, playing); };
  // Without a graphics card, full sharpness is too slow. Step the resolution down while moving, and back up at rest.
  const LEVELS = [2, 1, 0.6], gl = scene.renderer.getThreeRenderer(); let level = 0, shown = 0, gaps: number[] = [];
  const sharpness = (next: number) => { if (next === shown) return; shown = next; gl.setPixelRatio(LEVELS[next]!); gl.setSize(width, height, false); };
  const pace = (gap: number) => { gaps.push(gap); if (gaps.length < 8) return; const middle = [...gaps].sort((a, b) => a - b)[4]!; gaps = []; if (middle > 26 && level < LEVELS.length - 1) sharpness(++level); };
  const rest = () => sharpness(0);
  const tick = (now: number) => { if (disposed || !playing) return; const gap = Math.max(0, now - previous); time = Math.min(1, time + Math.min(100, gap) / 1000 / seconds); previous = now; pace(gap); if (time >= 1) { playing = false; rest(); } moving = playing; draw(); if (playing) frame = requestAnimationFrame(tick); };
  draw(true);
  return {
    toggle() { playing = !playing; if (playing) { if (time >= 1) time = 0; previous = performance.now(); gaps = []; sharpness(level); frame = requestAnimationFrame(tick); } else { moving = false; rest(); draw(); } onTime(time, playing); },
    seek(t) { playing = moving = false; cancelAnimationFrame(frame); rest(); time = Math.min(1, Math.max(0, t)); draw(); },
    update(next) { const old = figure.values; figure.set(next); try { draw(!playing); } catch (error) { figure.set(old); draw(!playing); throw error; } },
    dispose() { if (disposed) return; disposed = true; sizes.disconnect(); cancelAnimationFrame(frame); figure.dispose(); scene.dispose(); stage.remove(); text.remove(); },
  };
}
