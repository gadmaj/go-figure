import { Thread } from "./thread.ts";
import { check, wrap } from "../studio/body.ts";
import type { Film, Input, Result } from "../studio/run.ts";
export type { Film };
export interface Drawing extends Omit<Result, "body"> { svg: string }
interface Job { what: "still" | "film"; input: Input; keep?: boolean }
/** Runs drawing code in the sealed engine and returns a checked picture. */
export class Studio {
  private readonly thread: Thread<Job>;
  constructor(file: string, /** Keep the engine open between drawings with the same code, for sliders. */ private readonly keep = false) { this.thread = new Thread(file, "drawing engine", keep ? 45_000 : 16_000); }
  /** Start the engine early. Loading manim-web takes about half a second. */
  warm() { this.thread.warm(); }
  async draw(input: Input, title: string, description: string): Promise<Drawing> { const { body, ...rest } = await this.thread.send({ what: "still", input, keep: this.keep }) as Result; return { ...rest, svg: wrap(body, title, description) }; }
  async film(input: Input): Promise<Film> { const film = await this.thread.send({ what: "film", input, keep: this.keep }) as Film; for (const p of film.paths) check(p); return film; }
  dispose() { return this.thread.dispose(); }
}
