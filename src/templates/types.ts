import type { Static, TSchema } from "typebox";
import { Canvas } from "../draw/canvas.ts";
import { smooth, states } from "../draw/tween.ts";
export type Subject = "materials" | "mechanics" | "physics" | "linear-algebra" | "calculus" | "geometry" | "signals" | "machine-learning" | "computer-science" | "robotics";
export interface Template<S extends TSchema = TSchema> {
  id: string;
  title: string;
  subject: Subject;
  /** Tells the drawer when this template fits. */
  use: string;
  schema: S;
  example: Static<S>;
  /** Checks a schema cannot express. Return readable problems. */
  check?(values: Static<S>): string[];
  /** Draw the figure at time t from 0 to 1. Must be deterministic. */
  scene(c: Canvas, values: Static<S>, t: number): void;
  /** Length of the animation. Omit when the figure does not move. */
  seconds?: number;
  /** The scene jumps between fixed states. The player then glides from one to the next. */
  stepped?: boolean;
  /** The moment used for the still image. Defaults to the end. */
  still?: number;
  /** Plain-language description for screen readers. */
  describe(values: Static<S>): string;
  /** Topics in the owner's reference list that this template covers. */
  covers?: string[];
}
export const template = <S extends TSchema>(definition: Template<S>): Template => definition as unknown as Template;
export function render(t: Template, values: unknown, time = t.still ?? 1): Canvas { const c = new Canvas(); t.scene(c, values as never, time); return c; }
/** The moving version of a figure: like render, but a stepped template glides between its states. */
export function film(t: Template, values: unknown): (time: number) => Canvas {
  if (!t.stepped) return time => render(t, values, time);
  const seconds = t.seconds ?? 1, list = states(time => render(t, values, time).shapes, Math.round(seconds * 50));
  return time => { const c = new Canvas(); c.shapes.push(...smooth(list, time, 0.75 / seconds)); return c; };
}
export const renderSvg = (t: Template, values: unknown, time?: number) => render(t, values, time).toSvg(t.title, t.describe(values as never));
/** Part of the animation from a to b, eased, clamped to 0..1. */
export const span = (t: number, a: number, b: number) => { const s = Math.min(1, Math.max(0, (t - a) / (b - a))); return s * s * (3 - 2 * s); };
