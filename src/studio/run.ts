// Runs drawing code in the sealed engine: stills with their checks, and the frames of an animation.
import * as M from "manim-web";
import type { Outline } from "../draw/glyphs.ts";
import { COLORS, createKit, hex, ramp, SERIES, type Host, type Param } from "./kit.ts";
import { createParts } from "./parts.ts";
import { manimNames, useOutlines } from "./manim.ts";
import { useStage } from "./effects.ts";
import * as maths from "./maths.ts";
import { water } from "./water.ts";
import { symbols } from "./symbols.ts";
import { extra, FRAME, HOME, items, toPath, toPaths, type Item, type View } from "./paint.ts";
export interface Stencil { width: number; height: number; shapes: any[]; axes: { x: [number, number]; y: [number, number]; box: [number, number, number, number] }[] }
export interface Engine { outline(tex: string): Outline; template(id: string, values: unknown): Stencil }
export interface Input { code: string; params?: Record<string, number | boolean> }
export interface Result { body: string; params: Param[]; texts: string[]; problems: string[]; notes: string[]; animated: boolean; shapes: number }
/** Frames of an animation. Each frame lists indexes into `paths`, so shapes that stand still are stored once. */
export interface Film { fps: number; seconds: number; paths: string[]; frames: number[][] }
export const LIMITS = { code: 16000, shapes: 9000, points: 260000, svg: 1_600_000, seconds: 40, film: 14_000_000 };
type Clock = (seconds: number, frame: (t: number) => void) => Promise<void>;
let names: Record<string, unknown> | undefined;
/** TeX needs a backslash that JavaScript strings swallow: "\\theta" typed with one backslash would lose it. Put the second one back. */
export function strings(code: string): string {
  const fix = (s: string) => s.replace(/\\(\\|[A-Za-z]+|[^A-Za-z\\])/g, (all, next: string) => next === "\\" || /^(u[0-9a-fA-F]{4}|u\{|x[0-9a-fA-F]{2}$)/.test(next) || next.length === 1 && /[^A-Za-z]/.test(next) && !/[,;:!]/.test(next) ? all : /^n/.test(next) && !/^(nu|nabla|neq|ne|not|ni|nearrow|nwarrow|neg|newline|nmid|nparallel|ncong|notin|natural)$/.test(next) ? all : `\\\\${next}`);
  let out = "", i = 0; while (i < code.length) {
    const c = code[i]!, two = code.slice(i, i + 2); if (two === "//" || two === "/*") { const end = two === "//" ? code.indexOf("\n", i) : code.indexOf("*/", i) + 2; const stop = end < i + 2 ? code.length : end; out += code.slice(i, stop); i = stop; continue; }
    if (c !== '"' && c !== "'" && c !== "`") { out += c; i++; continue; }
    let j = i + 1; while (j < code.length && code[j] !== c) j += code[j] === "\\" ? 2 : 1; const raw = /String\.raw\s*$/.test(out); out += raw ? code.slice(i, j + 1) : c + fix(code.slice(i + 1, j)) + (code[j] ?? ""); i = j + 1;
  } return out;
}
const taken = /^(const|let|var|function|class)$/;
/** People name a thing after the helper that makes it: `const axes = axes({…})`. Send such calls to the helper itself. */
export function mend(code: string, known: ReadonlySet<string>): string {
  code = code.replace(/^\s*```[a-z]*\n?|\n?```\s*$/g, "").replace(/^\s*import\s[^;\n]*;?\s*$/gm, "").replace(/^\s*export\s+(default\s+)?/gm, ""); code = strings(code);
  const own = new Set<string>(), made = new Set<string>();
  for (const [, word, list, value] of code.matchAll(/\b(const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*([^\n]{0,60})/g)) { if (!taken.test(list!) && known.has(list!)) (/^(async\s*)?(function\b|\([^)]*\)\s*=>|[\w$]+\s*=>)/.test(value!) ? made : own).add(list!); void word; }
  for (const [, name] of code.matchAll(/\bfunction\s+([A-Za-z_$][\w$]*)/g)) made.add(name!);
  for (const name of own) if (!made.has(name)) code = code.replace(new RegExp(`(?<![.\\w$])(new\\s+)?${name.replace(/\$/g, "\\$")}\\s*\\(`, "g"), `kit.${name}(`);
  return code;
}
export interface Session { scene: M.Scene; list(): Item[]; view: View; params: Param[]; animated: boolean; notes: string[]; /** Time between frames, for updaters. */ dt: number; seconds: number }
/** Run the code. `clock` plays animations over real time; without it every animation jumps to its end. */
export async function execute(input: Input, engine: Engine, clock?: Clock, started?: (s: Session) => void): Promise<Session> {
  if (input.code.length > LIMITS.code) throw new Error(`The code is ${input.code.length} characters long. Keep it under ${LIMITS.code}.`);
  const outline = (tex: string) => { if (tex.length > 400) throw new Error(`A label is ${tex.length} characters long. Keep labels short.`); return engine.outline(symbols(tex)); }; useOutlines(outline); names ??= manimNames();
  const scene = new M.Scene(undefined as never, { headless: true, width: 960, height: 540 } as never), session: Session = { scene, list: () => items(scene.mobjects), view: HOME, params: [], animated: false, notes: [], dt: 1 / 60, seconds: 0 }; let total = 0; useStage(scene);
  const has = (o: M.Mobject) => [...scene.mobjects].includes(o), settle = () => { for (const s of kit.spaces) s.flush(); };
  const run = async (list: unknown[]): Promise<void> => {
    session.animated = true; settle(); const anims = list.flat().filter(Boolean).map(a => { const b = typeof a === "object" && "build" in (a as object) ? (a as any).build() : a; try { return b instanceof M.Animation ? b : (M as any).prepareAnimation(b) as M.Animation; } catch { throw new Error("play() takes animations, such as Create(shape), FadeIn(shape) or shape.animate.shift([1, 0, 0])."); } }); if (!anims.length) return;
    for (const a of anims) for (const m of targets(a)) if (m instanceof M.Mobject && !(a as any).remover && !inScene(m)) scene.add(m);
    for (const a of anims) a.begin(); const length = Math.min(12, Math.max(...anims.map(a => a.duration || 0))); total += length; if (total > LIMITS.seconds) throw new Error(`The animation is longer than ${LIMITS.seconds} seconds.`);
    if (clock && length > 0) await clock(length, t => { for (const a of anims) a.interpolateAt(Math.min(1, a.duration ? t * length / a.duration : 1)); tick(session.dt); });
    for (const a of anims) { a.interpolateAt(1); a.finish(); a.cleanUpFromScene?.(scene as never); if ((a as any).remover) scene.remove(a.mobject); } tick(session.dt);
  };
  const inScene = (m: M.Mobject) => { for (let o: any = m; o; o = o.parent) if (has(o)) return true; return false; };
  const targets = (a: any): M.Mobject[] => Array.isArray(a.animations) ? a.animations.flatMap(targets) : a.mobject ? [a.mobject] : [], tick = (dt: number) => { for (const o of [...scene.mobjects]) (o as any).update?.(dt); };
  const wait = async (s = 1) => { s = Math.min(5, Math.max(0, +s || 0)); total += s; if (clock) await clock(s, () => tick(session.dt)); };
  const host: Host = { outline, params: input.params ?? {}, play: (a) => run(a), wait, still() {}, template: engine.template as never };
  const kit = createKit(scene, host), parts = createParts(kit); session.params = kit.params; session.list = () => { settle(); return items(scene.mobjects); };
  const param = (name: string, value: number | boolean, o: { min?: number; max?: number; step?: number } = {}) => { if (kit.params.length >= 5) throw new Error("Use at most five values with param()."); const set = input.params?.[name], v = typeof value === "number" && typeof set === "number" && Number.isFinite(set) ? Math.min(o.max ?? Infinity, Math.max(o.min ?? -Infinity, set)) : typeof value === "boolean" && typeof set === "boolean" ? set : value; kit.params.push(typeof value === "number" ? { name: String(name).slice(0, 60), value: v, min: o.min ?? Math.min(0, value * 2), max: o.max ?? Math.max(1, value * 2), step: o.step ?? ((o.max ?? value * 2) - (o.min ?? 0)) / 50 } : { name: String(name).slice(0, 60), value: v }); return v; };
  /** Redraw everything inside `draw` for t from 0 to 1. The still picture uses `still`. */
  const motion = async (seconds: number, draw: (t: number) => void, o: { still?: number } = {}) => { session.animated = true; let mine: M.Mobject[] = []; const step = (t: number) => { for (const m of mine) scene.remove(m); const from = kit.made.length; draw(t); settle(); mine = kit.made.splice(from); }; seconds = Math.min(12, Math.max(0.2, seconds)); total += seconds; if (clock) await clock(seconds, step); else step(o.still ?? 1); };
  /** One of go figure!'s tested drawings, placed as a starting point. `at(x, y)` uses its axes. */
  const template = (id: string, values: unknown = {}, o: { scale?: number; center?: readonly number[] } = {}) => { const s = engine.template(id, values), f = 7.9 / s.height * (o.scale ?? 1), c = kit.at(o.center ?? [0, 0]), put = (p: readonly number[]): [number, number] => [c[0] + (p[0]! - s.width / 2) * f, c[1] - (p[1]! - s.height / 2) * f], g = kit.group(...s.shapes.map((q, i) => { const z = (i / s.shapes.length) * 0.5 - 1; if (q.kind === "label") { const l = kit.letter(q.tex, put(q.at), { size: q.size * f, color: q.color, anchor: q.anchor, rotate: -q.rotate, halo: q.halo, fixed: true, opacity: q.opacity }); return l; } const pts = q.points.map(put); return kit.shape([kit.bezier(q.closed ? [...pts, pts[0]] : pts)], { color: q.stroke?.color ?? q.fill ?? "white", width: q.stroke ? q.stroke.width * f * 100 : 0, opacity: q.stroke?.opacity ?? 1, dash: q.stroke?.dash?.map((v: number) => v * f) as never, fill: q.fill, fillOpacity: q.fillOpacity, z }); })), a = s.axes[0]; kit.join(g); return { mobject: g, at: (x: number, y: number) => { if (!a) throw new Error(`The template "${id}" has no axes, so use frame coordinates instead of at().`); return put([a.box[0] + (x - a.x[0]) / (a.x[1] - a.x[0]) * (a.box[2] - a.box[0]), a.box[3] - (y - a.y[0]) / (a.y[1] - a.y[0]) * (a.box[3] - a.box[1])]); } }; };
  const polar = (c: unknown, r: number, degrees: number): [number, number] => { const p = kit.at(c); return [p[0] + r * Math.cos(degrees * Math.PI / 180), p[1] + r * Math.sin(degrees * Math.PI / 180)]; };
  /** Numbers for the tutor. They are never drawn. */
  const tell = (...text: unknown[]) => { if (session.notes.length < 8) session.notes.push(text.map(t => typeof t === "number" ? String(Number(t.toPrecision(6))) : String(t)).join(" ").slice(0, 300)); };
  const { tex, words, note, line, dashed, arrow, doubleArrow, bent, path, smooth, polygon, rect, circle, ellipse, arc, sector, dot, ring, dim, angle, rightAngle, brace, hatch, axes, plane, numberLine, space } = kit;
  const api = { ...maths, water, tex, words, note, line, dashed, arrow, doubleArrow, bent, path, smooth, polygon, rect, circle, ellipse, arc, sector, dot, ring, dim, angle, rightAngle, brace, hatch, axes, plane, numberLine, space, ...parts, param, motion, template, tell, polar, play: (...a: unknown[]) => run(a), wait, scene: facade(scene, run, wait), COLORS, SERIES, color: hex, mix: (a: string, b: string, t: number) => ramp([hex(a), hex(b)], t), rad: (d: number) => d * Math.PI / 180, deg: (r: number) => r * 180 / Math.PI, PI: Math.PI };
  for (const k of ["axes", "plane", "space", "numberLine", ...Object.keys(parts)]) { const f = (api as Record<string, unknown>)[k]; if (typeof f === "function") (api as Record<string, unknown>)[k] = (...a: unknown[]) => guard(k, (f as (...a: unknown[]) => unknown)(...a)); }
  const all: Record<string, unknown> = { ...names, ...api, kit: api, ...Object.fromEntries(["sin", "cos", "tan", "asin", "acos", "atan", "atan2", "sqrt", "exp", "log", "log10", "log2", "abs", "min", "max", "floor", "ceil", "round", "hypot", "sinh", "cosh", "tanh", "sign"].map(k => [k, (Math as any)[k]])) };
  started?.(session); const keys = Object.keys(all); let f: (...a: unknown[]) => Promise<void>;
  const source = mend(input.code, new Set(Object.keys(api)));
  try { f = new Function(...keys, `"use strict"; return (async () => {\n${source}\n})();`) as never; } catch (e) { throw new Error(`The code does not parse: ${(e as Error).message}`); }
  try { await f(...keys.map(k => all[k])); } catch (e) { throw new Error(explain(e as Error) + where(e as Error, source)); } settle(); session.seconds = total;
  return session;
}
/** What a helper returns, with a clear message for a method it does not have. The engine alone would only say "not a function". */
const guard = <T,>(name: string, made: T): T => !made || typeof made !== "object" || Array.isArray(made) || made instanceof M.Mobject || (Object.getPrototypeOf(made) as unknown) !== Object.prototype ? made : new Proxy(made as object, { get(o, k) { if (typeof k === "symbol" || k in o || k === "then" || k === "toJSON") return (o as any)[k]; throw new Error(`${name}() gives no "${k}". It has: ${Object.keys(o).filter(x => x !== "flush").join(", ")}.`); } }) as T;
/** The parts of a Manim scene that make sense here. */
const facade = (scene: M.Scene, run: (l: unknown[]) => Promise<void>, wait: (s?: number) => Promise<void>) => ({ add: (...o: M.Mobject[]) => { for (const m of o.flat()) if (!(m instanceof M.Mobject)) throw new Error("scene.add() takes manim-web objects. Helpers such as axes() and block() add themselves."); scene.add(...o); }, remove: (...o: M.Mobject[]) => scene.remove(...o), play: (...a: unknown[]) => run(a), wait, get mobjects() { return scene.mobjects; } });
const explain = (e: Error) => { const t = String(e?.message ?? e); if (t === "interrupted") return "The code ran too long. Use fewer steps or check for an endless loop."; if (t === "out of memory") return "The code used too much memory. Use fewer pieces."; if (/stack/.test(t)) return "A function calls itself without end."; const m = /(?:Cannot access '(\w+)' before|(\w+) is not initialized)/.exec(t); return m ? `${t}. Give your own variable a different name from the helper "${m[1] ?? m[2]}".` : t.slice(0, 600); };
/** The line of the drawing code that an error comes from. Code made with new Function has no file name of its own. */
const where = (e: Error, source: string): string => { const lines = source.split("\n"), at = /(?:<anonymous>|<input>):(\d+)(?::\d+)?\)?\s*$/m.exec(String(e?.stack ?? "").split("\n").filter(l => !/studio\.js|studio\.mjs|src\/studio/.test(l)).join("\n")), n = at ? Number(at[1]) - HEAD : 0, line = lines[n - 1]?.trim(); return line ? ` In line ${n}: ${line.slice(0, 160)}` : ""; };
/** Lines that new Function and the wrapper put before the first line of the code. */
const HEAD = (() => { try { new Function("a", '"use strict"; return (() => {\nthrow new Error("x");\n})();')(); } catch (e) { const m = /(?:<anonymous>|<input>):(\d+)/.exec(String((e as Error).stack)); return m ? Number(m[1]) - 1 : 0; } return 0; })();

// ---- layout
interface Box { x0: number; x1: number; y0: number; y1: number }
const bounds = (i: Item): Box => { const b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity }; for (const p of i.paths) for (const [x, y] of p as [number, number][]) { if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x; if (y < b.y0) b.y0 = y; if (y > b.y1) b.y1 = y; } const w = i.stroke ? i.width / 2 : 0; return { x0: b.x0 - w, x1: b.x1 + w, y0: b.y0 - w, y1: b.y1 + w }; };
const common = (a: Box, b: Box, pad = 0) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) + pad) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) + pad), area = (b: Box) => Math.max(1e-6, (b.x1 - b.x0) * (b.y1 - b.y0)), moved = (b: Box, x: number, y: number): Box => ({ x0: b.x0 + x, x1: b.x1 + x, y0: b.y0 + y, y1: b.y1 + y });
const readable = (tex: string) => tex.replace(/\\text\{([^}]*)\}/g, "$1").replace(/\s+/g, " ").trim().slice(0, 60);
type Moves = Map<string, { by: [number, number]; halo: boolean; gone?: boolean }>;
/** Labels with a name that stays the same from frame to frame: the text, and which one of that text it is. */
const named = (list: readonly Item[]): [Item, string][] => { const seen = new Map<string, number>(); return list.flatMap(i => { const l = extra(i.source).label; if (!l) return []; const n = seen.get(l.tex) ?? 0; seen.set(l.tex, n + 1); return [[i, `${l.tex}#${n}`] as [Item, string]]; }); };
/** Move free labels off other labels and lines, fit the drawing to the frame, and report what is still wrong. */
export function arrange(s: Session): { list: Item[]; problems: string[]; moves: Moves; box?: Box } {
  let list = s.list(); const problems: string[] = [], moves: Moves = new Map(); if (!list.length) return { list, problems: ["Nothing was drawn."], moves };
  const points = list.reduce((n, i) => n + i.paths.reduce((m, p) => m + p.length, 0), 0); if (list.length > LIMITS.shapes || points > LIMITS.points) throw new Error(`The drawing has ${list.length} shapes and ${points} points. Use fewer pieces.`);
  const labels = list.filter(i => extra(i.source).label).map(i => ({ i, e: extra(i.source).label!, b: bounds(i) })), strokes: [number, number][] = [];
  for (const i of list) if (!extra(i.source).label && i.stroke && i.z > -5 && i.strokeOpacity > 0.3) for (const p of i.paths) for (let k = 0; k + 3 < p.length; k += 3) { const a = p[k]!, b = p[k + 3]!, n = Math.min(40, Math.max(1, Math.ceil(Math.hypot(b[0]! - a[0]!, b[1]! - a[1]!) / 0.07))); for (let j = 0; j < n; j++) strokes.push([a[0]! + (b[0]! - a[0]!) * j / n, a[1]! + (b[1]! - a[1]!) * j / n]); }
  // Arrowheads and dots have no line around them, but a label must not sit on them either.
  for (const i of list) if (!extra(i.source).label && !i.stroke && i.fill && i.fillOpacity > 0.5 && i.z > -5) { const b = bounds(i); if (b.x1 - b.x0 < 0.5 && b.y1 - b.y0 < 0.5 && b.x1 - b.x0 > 0.07) for (const u of [0.05, 0.35, 0.65, 0.95]) for (const v of [0.05, 0.35, 0.65, 0.95]) strokes.push([b.x0 + (b.x1 - b.x0) * u, b.y0 + (b.y1 - b.y0) * v]); }
  const start = new Map(labels.map(l => [l.i, [...l.i.source.getCenter()]]));
  const near = new Map<string, [number, number][]>(); for (const p of strokes) { const k = `${Math.floor(p[0])},${Math.floor(p[1])}`; let v = near.get(k); if (!v) near.set(k, v = []); v.push(p); }
  const hits = (b: Box) => { let n = 0; for (let x = Math.floor(b.x0); x <= Math.floor(b.x1); x++) for (let y = Math.floor(b.y0); y <= Math.floor(b.y1); y++) for (const p of near.get(`${x},${y}`) ?? []) if (p[0] > b.x0 + 0.02 && p[0] < b.x1 - 0.02 && p[1] > b.y0 + 0.02 && p[1] < b.y1 - 0.02) n++; return n; };
  const cost = (l: typeof labels[number], b: Box) => { let c = 0; for (const o of labels) if (o !== l) c += 14 * common(b, o.b, 0.04) / Math.min(area(b), area(o.b)); c += l.e.halo ? 0 : Math.min(5, hits(b) * 0.45); for (const v of [-b.x0 - FRAME.width / 2, b.x1 - FRAME.width / 2, -b.y0 - FRAME.height / 2, b.y1 - FRAME.height / 2]) if (v > 0) c += 0.6 * v; return c; };
  for (let pass = 0; pass < 2; pass++) for (const l of labels) { if (l.e.fixed || l.e.halo) continue; let best = cost(l, l.b), by: [number, number] = [0, 0]; if (best < 0.4) continue; for (const r of [0.12, 0.22, 0.34, 0.48, 0.64, 0.85]) for (let a = 0; a < 16; a++) { const x = r * Math.cos(a * Math.PI / 8), y = r * Math.sin(a * Math.PI / 8), c = cost(l, moved(l.b, x, y)) + r * 1.2; if (c < best - 0.15) { best = c; by = [x, y]; } } if (by[0] || by[1]) { l.i.source.shift([by[0], by[1], 0]); l.b = moved(l.b, ...by); } }
  for (const l of labels) if (!l.e.fixed && hits(l.b) > 1) l.e.halo = true;
  for (const [l, k] of named(list)) { const m = labels.find(x => x.i === l)!, c = l.source.getCenter(), from = start.get(l)!; moves.set(k, { by: [c[0] - from[0]!, c[1] - from[1]!], halo: m.e.halo }); }
  // A part and the code around it may both name the same thing, such as a joint at a support. One label is enough.
  const keys = new Map(named(list)); for (let i = 0; i < labels.length; i++) for (let j = 0; j < i; j++) { const a = labels[i]!, o = labels[j]!; if (a.e.tex === o.e.tex && /[A-Za-z]/.test(a.e.tex) && !a.e.fixed && !o.e.fixed && !extra(o.i.source).hidden && Math.hypot((a.b.x0 + a.b.x1 - o.b.x0 - o.b.x1) / 2, (a.b.y0 + a.b.y1 - o.b.y0 - o.b.y1) / 2) < 0.4 + a.e.height) { extra(a.i.source).hidden = true; moves.get(keys.get(a.i)!)!.gone = true; break; } }
  list = s.list(); const b = list.map(bounds).reduce((a, c) => ({ x0: Math.min(a.x0, c.x0), x1: Math.max(a.x1, c.x1), y0: Math.min(a.y0, c.y0), y1: Math.max(a.y1, c.y1) })), w = b.x1 - b.x0, h = b.y1 - b.y0, fit = Math.min((FRAME.width - 0.5) / w, (FRAME.height - 0.4) / h), over = -b.x0 > FRAME.width / 2 - 0.1 || b.x1 > FRAME.width / 2 - 0.1 || -b.y0 > FRAME.height / 2 - 0.1 || b.y1 > FRAME.height / 2 - 0.1;
  s.view = fit < 1 || over || fit > 1.12 ? { scale: Math.min(1.35, fit), x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 } : HOME;
  if (fit < 0.62) problems.push(`The drawing is ${w.toFixed(1)} wide and ${h.toFixed(1)} high, but the frame is 14.2 by 8. It runs from x=${b.x0.toFixed(1)} to ${b.x1.toFixed(1)} and y=${b.y0.toFixed(1)} to ${b.y1.toFixed(1)}. Make it fit.`);
  for (let i = 0; i < labels.length; i++) { const p = labels[i]!; if (p.e.rotate % 90 || extra(p.i.source).hidden) continue; if (p.e.height * s.view.scale < 0.1 && p.e.width * s.view.scale < 0.1) continue; for (let j = i + 1; j < labels.length; j++) { const q = labels[j]!; if (q.e.rotate % 90 || extra(q.i.source).hidden) continue; const k = common(p.b, q.b) / Math.min(area(p.b), area(q.b)); if (k > 0.22 && problems.length < 6) problems.push(p.e.tex === q.e.tex && k > 0.9 ? `The label "${readable(p.e.tex)}" is drawn twice in the same place.` : `The labels "${readable(p.e.tex)}" and "${readable(q.e.tex)}" overlap near (${((q.b.x0 + q.b.x1) / 2).toFixed(1)}, ${((q.b.y0 + q.b.y1) / 2).toFixed(1)}).`); } }
  return { list, problems, moves, box: b };
}
/** A still picture with its checks. */
export async function still(input: Input, engine: Engine): Promise<Result> {
  const s = await execute(input, engine), { list, problems } = arrange(s), body = toPaths(list, s.view); if (body.length > LIMITS.svg) throw new Error("The drawing is too detailed. Use fewer samples or pieces.");
  return { body, params: s.params, texts: [...new Set(list.flatMap(i => { const l = extra(i.source).label; return l ? [readable(l.tex)] : []; }))].slice(0, 120), problems, notes: s.notes, animated: s.animated, shapes: list.length };
}

/** The frames of an animation, as many per second as this drawing allows. Labels stay where the still picture has them. */
export async function film(input: Input, engine: Engine): Promise<Film> {
  const shown = await execute(input, engine), { moves, box } = arrange(shown); if (!shown.animated || !shown.seconds || !box) throw new Error("This figure has no animation.");
  // A quick run first: how long one frame takes, and how far things move.
  let spent = 0, count = 0; let probing: Session | undefined; const reach = { ...box }; await execute(input, engine, async (_s, frame) => { for (let i = 0; i <= 5; i++) { const at = Date.now(); frame(i / 5); for (const x of probing!.list()) { toPath(x, HOME, 10); const c = bounds(x); reach.x0 = Math.min(reach.x0, c.x0); reach.x1 = Math.max(reach.x1, c.x1); reach.y0 = Math.min(reach.y0, c.y0); reach.y1 = Math.max(reach.y1, c.y1); } spent += Date.now() - at; count++; } }, s => { probing = s; });
  const v = shown.view, w = FRAME.width / v.scale, h = FRAME.height / v.scale, out = Math.max(v.x - w / 2 - reach.x0, reach.x1 - v.x - w / 2, v.y - h / 2 - reach.y0, reach.y1 - v.y - h / 2) > 0.15, view: View = out ? { scale: Math.min(1, (FRAME.width - 0.5) / (reach.x1 - reach.x0), (FRAME.height - 0.4) / (reach.y1 - reach.y0)), x: (reach.x0 + reach.x1) / 2, y: (reach.y0 + reach.y1) / 2 } : v;
  const each = spent / Math.max(1, count); let rates = [60, 30, 24].filter(f => f * shown.seconds * each < (f === 60 ? 4500 : 15000)); if (!rates.length) throw new Error("This figure is too detailed to play smoothly.");
  for (const fps of rates) {
    const known = new Map<string, number>(), paths: string[] = [], frames: number[][] = []; let size = 0, session: Session | undefined;
    const snap = () => { let list = session!.list(); const names = named(list), gone = new Set(names.filter(([, k]) => moves.get(k)?.gone).map(x => x[0])); list = list.filter(i => !gone.has(i)); for (const [i, k] of names) { const m = moves.get(k), l = extra(i.source).label!; if (m && !l.fixed) { i.move = m.by; l.halo = m.halo; } } frames.push(list.map(i => { const p = toPath(i, view, 10); let n = known.get(p); if (n === undefined) { known.set(p, n = paths.length); paths.push(p); size += p.length; } return n; })); };
    try {
      await execute(input, engine, async (seconds, frame) => { const n = Math.max(1, Math.round(seconds * fps)); for (let i = frames.length ? 1 : 0; i <= n; i++) { frame(i / n); snap(); if (size > LIMITS.film) throw new Error("too big"); } }, s => { session = s; s.dt = 1 / fps; }); snap();
      return { fps, seconds: frames.length / fps, paths, frames };
    } catch (e) { if ((e as Error).message !== "too big") throw e; }
  }
  throw new Error("This figure is too detailed to play smoothly.");
}
