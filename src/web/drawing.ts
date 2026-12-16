// Sliders and playback for a figure that was drawn for its question. The sealed engine in the backend makes every picture.
import type { PluginFrontendContext } from "learnharness-plugin-api";
import type { FigureView } from "../contract.ts";
import type { Film } from "../studio/run.ts";
import { el, message } from "./dom.ts";
import { playFilm, type FilmPlayer } from "./film.ts";
type Values = Record<string, number | boolean>;
/** Fill `panel` with the controls and draw into `stage`. Returns a function that stops everything. */
export function explore(stage: HTMLElement, panel: HTMLElement, ctx: Pick<PluginFrontendContext, "ui" | "call">, figure: FigureView, show: (svg: string) => void, signal: AbortSignal): () => void {
  const doc = stage.ownerDocument, plays = !!figure.animated && figure.animations, params = figure.params ?? [], status = el(doc, "p", "gf-status"); status.setAttribute("role", "status"); let values: Values = Object.fromEntries(params.map(p => [p.name, p.value])), player: FilmPlayer | undefined, busy = false, again = false, gone = false, ticket = 0;
  const stop = () => { ticket++; player?.dispose(); player = undefined; };
  if (plays) {
    const row = el(doc, "div", "gf-playbar"), time = el(doc, "input", "gf-time"); time.type = "range"; time.min = "0"; time.max = "1000"; time.value = "1000"; time.setAttribute("aria-label", "Position in the animation"); panel.append(row); let label = "Play";
    const button = ctx.ui.mountButton(row, { label, size: "sm", variant: "secondary", onClick: () => start(true) }, { signal }); row.append(time);
    const start = async (play: boolean) => {
      if (player) { if (play) player.toggle(); return; } const mine = ++ticket; status.textContent = "Preparing the animation…"; button.update({ disabled: true });
      try { const film = await ctx.call<Film>("figure.film", { id: figure.id, params: values }); if (gone || mine !== ticket) return; stage.replaceChildren(); player = playFilm(stage, film, figure.description, (t, moving) => { time.value = String(Math.round(t * 1000)); const next = moving ? "Pause" : "Play"; if (next !== label) { label = next; button.update({ label }); } }); status.textContent = ""; if (play) player.toggle(); }
      catch (error) { if (!gone && mine === ticket) status.textContent = `The animation could not be made: ${message(error)}`; } finally { if (!gone) button.update({ disabled: false }); }
    };
    time.oninput = () => player ? player.seek(Number(time.value) / 1000) : void start(false); void start(true);
  }
  /** Latest values win: while one picture is made, newer values wait, and older ones are dropped. */
  const redraw = async () => {
    stop(); if (busy) { again = true; return; } busy = true;
    try { do { again = false; const { svg } = await ctx.call<{ svg: string }>("figure.change", { id: figure.id, params: values }); if (gone) return; if (!player) show(svg); status.textContent = ""; } while (again); }
    catch (error) { if (!gone) status.textContent = message(error); } finally { busy = false; if (again && !gone) void redraw(); }
  };
  const grid = el(doc, "div", "gf-values"); panel.append(grid, status);
  for (const p of params) {
    const cell = el(doc, "div", "gf-value"); grid.append(cell);
    if (typeof p.value === "boolean") { const box = ctx.ui.mountCheckbox(cell, { label: p.name, checked: p.value, onChange(v) { values = { ...values, [p.name]: v }; box.update({ checked: v }); void redraw(); } }, { signal }); cell.append(el(doc, "span", "", p.name)); cell.classList.add("gf-check"); continue; }
    // Sliders accept only min plus a whole number of steps, so start the range where the first value fits.
    const low = p.min ?? 0, max = p.max ?? 1, step = p.step && p.step > 0 ? p.step : (max - low) / 50 || 1, min = Number((p.value - Math.floor((p.value - low) / step + 1e-9) * step).toPrecision(12));
    const slider = ctx.ui.mountSlider(cell, { label: p.name, showLabel: true, value: p.value, min, max, step, onChange(v) { values = { ...values, [p.name]: v }; slider.update({ value: v }); void redraw(); } }, { signal });
  }
  return () => { gone = true; stop(); panel.replaceChildren(); };
}
