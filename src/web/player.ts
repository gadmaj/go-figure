import * as THREE from "three";
import { Animation, Mobject, Scene, linear } from "manim-web";
import { COLORS, type Canvas } from "../draw/canvas.ts";
import { render, type Template } from "../templates/types.ts";
import { triangles } from "./frame.ts";

const UNIT = 54; // figure pixels per manim unit
/** A whole figure as one manim-web object, so surfaces with a thousand faces stay smooth. */
class Figure extends Mobject {
  canvas!: Canvas;
  private mesh?: THREE.Mesh;
  constructor(readonly template: Template, public values: unknown, private readonly labels: (canvas: Canvas) => void) { super(); this.show(0); }
  show(t: number) {
    this.canvas = render(this.template, this.values, t);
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
  let last = "";
  const labels = (canvas: Canvas) => { const svg = canvas.labelsSvg(); if (svg !== last) text.innerHTML = last = svg; };
  const figure = new Figure(template, values, labels), { width, height } = figure.canvas;
  const scene = new Scene(stage, { width, height, frameWidth: width / UNIT, frameHeight: height / UNIT, backgroundColor: COLORS.paper, pixelRatio: 2, antialias: true, autoRender: false });
  scene.add(figure);
  let time = start, playing = false, previous = 0, frame = 0, disposed = false;
  const seconds = template.seconds ?? 1, run = new Run(figure, { duration: seconds, rateFunc: linear });
  const draw = () => { run.interpolateAt(time); scene.render(); onTime(time, playing); };
  const tick = (now: number) => { if (disposed || !playing) return; time = Math.min(1, time + Math.min(0.1, (now - previous) / 1000) / seconds); previous = now; if (time >= 1) playing = false; draw(); if (playing) frame = requestAnimationFrame(tick); };
  draw();
  return {
    toggle() { playing = !playing; if (playing) { if (time >= 1) time = 0; previous = performance.now(); frame = requestAnimationFrame(tick); } onTime(time, playing); },
    seek(t) { playing = false; cancelAnimationFrame(frame); time = Math.min(1, Math.max(0, t)); draw(); },
    update(next) { const old = figure.values; figure.values = next; try { draw(); } catch (error) { figure.values = old; draw(); throw error; } },
    dispose() { if (disposed) return; disposed = true; cancelAnimationFrame(frame); figure.dispose(); scene.dispose(); stage.remove(); text.remove(); },
  };
}
