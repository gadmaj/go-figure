import type { PluginFrontendContext } from "learnharness-plugin-api";
import type { FigureView } from "../contract.ts";
import { el, message } from "./dom.ts";
import type { Player } from "./player.ts";
type Ctx = Pick<PluginFrontendContext, "ui" | "call">;
/** Browsers allow only a few WebGL drawings at once, so at most one figure plays. */
let playing: { stop(): void } | undefined;

/** Show a figure. Playing and changing values stay off until its question is answered, because both can give the answer away. */
export async function mountFigure(container: HTMLElement, ctx: Ctx, id: string, { signal, unlocked, large = false }: { signal: AbortSignal; unlocked: boolean; large?: boolean }): Promise<void> {
  const doc = container.ownerDocument, root = el(doc, "figure", "gf-figure"), stage = el(doc, "div", "gf-frame"), status = el(doc, "p", "gf-status", "Loading the figure…"); status.setAttribute("role", "status"); root.append(stage, status); container.append(root);
  signal.addEventListener("abort", () => root.remove(), { once: true });
  let figure: FigureView; try { figure = await ctx.call<FigureView>("figure", { id }); } catch (error) { if (!signal.aborted) status.textContent = message(error); return; }
  if (signal.aborted) return; status.textContent = "";
  const picture = () => { if ("svg" in figure.picture) { const holder = el(doc, "div", "gf-still"); holder.innerHTML = figure.picture.svg; return holder; } const img = el(doc, "img", "gf-still"); img.src = figure.picture.png; img.alt = figure.description; return img; };
  stage.append(picture());
  if (figure.source) root.append(el(doc, "figcaption", "gf-credit", `${figure.kind === "drawing" ? "Redrawn from" : "From"} ${figure.source.file}, page ${figure.source.page}`));
  const bar = el(doc, "div", "gf-bar"), panel = el(doc, "div", "gf-controls"); root.append(bar, panel);
  if (!large) ctx.ui.mountButton(bar, { label: "Enlarge", variant: "ghost", size: "sm", onClick() { ctx.ui.openSurface({ title: figure.title, background: "opaque", content(body, inner) { const wide = el(doc, "div", "gf-large"); body.append(wide); void mountFigure(wide, ctx, id, { signal: inner, unlocked, large: true }); } }, { signal }); } }, { signal });
  if (unlocked && figure.kind === "drawing") {
    const plays = !!figure.animated && figure.animations, start = plays ? figure.params?.length ? "Play and change values" : "Play" : "Change values"; if (!plays && !figure.params?.length) return; let close: (() => void) | undefined, ticket = 0;
    const mine = { stop() { ticket++; close?.(); close = undefined; stage.replaceChildren(picture()); button.update({ label: start }); } };
    const button = ctx.ui.mountButton(bar, { label: start, variant: "secondary", size: "sm", async onClick() {
      if (close) return mine.stop(); playing?.stop(); playing = mine; const now = ++ticket, { explore } = await import("./drawing.ts"); if (signal.aborted || now !== ticket) return;
      close = explore(stage, panel, ctx, figure, svg => { const holder = el(doc, "div", "gf-still"); holder.innerHTML = svg; stage.replaceChildren(holder); }, signal); button.update({ label: "Back to the question's figure" });
    } }, { signal });
    signal.addEventListener("abort", () => { close?.(); if (playing === mine) playing = undefined; }, { once: true }); return;
  }
  if (!unlocked || figure.kind !== "template" || !figure.templateId) return;

  let player: Player | undefined, values = figure.values, opened = false;
  const own = { stop() { player?.dispose(); player = undefined; panel.replaceChildren(); opened = false; stage.replaceChildren(picture()); button.update({ label: start }); } };
  const { findTemplate } = await import("../templates/index.ts"), found = findTemplate(figure.templateId); if (signal.aborted || !found) return;
  const template = found, plays = !!template.seconds && figure.animations, start = plays ? "Play and change values" : "Change values";
  const open = async () => {
    if (opened) return own.stop(); opened = true; playing?.stop(); playing = own; button.update({ label: "Back to the question's figure", disabled: true });
    try {
      const [{ createPlayer }, { controls, change, refusal }] = await Promise.all([import("./player.ts"), import("./explore.ts")]); if (signal.aborted || !opened) return; values = figure.values; stage.replaceChildren();
      const time = el(doc, "input", "gf-time"); time.type = "range"; time.min = "0"; time.max = "1000"; time.setAttribute("aria-label", "Position in the animation"); const row = el(doc, "div", "gf-playbar"), still = template.still ?? 1;
      let play: ReturnType<Ctx["ui"]["mountButton"]> | undefined, label = "";
      player = createPlayer(stage, template, values, still, (t, moving) => { time.value = String(Math.round(t * 1000)); const next = moving ? "Pause" : "Play"; if (next !== label) { label = next; play?.update({ label }); } });
      if (plays) { panel.append(row); play = ctx.ui.mountButton(row, { label: "Play", size: "sm", variant: "secondary", onClick: () => player?.toggle() }, { signal }); row.append(time); time.oninput = () => player?.seek(Number(time.value) / 1000); player.toggle(); }
      const grid = el(doc, "div", "gf-values"), problem = el(doc, "p", "gf-status"); problem.setAttribute("role", "status"); panel.append(grid, problem);
      for (const c of controls(template, values)) {
        const cell = el(doc, "div", "gf-value"); grid.append(cell);
        const set = (next: number | boolean) => { const all = change(values, c.path, next), no = refusal(template, all); if (!no) try { player!.update(all); values = all; problem.textContent = ""; return true; } catch (error) { problem.textContent = message(error); return false; } problem.textContent = no; return false; };
        if (c.kind === "boolean") { const box = ctx.ui.mountCheckbox(cell, { label: c.label, checked: c.value as boolean, onChange(v) { if (set(v)) box.update({ checked: v }); } }, { signal }); cell.append(el(doc, "span", "", c.label)); cell.classList.add("gf-check"); }
        else { const slider = ctx.ui.mountSlider(cell, { label: c.label, showLabel: true, value: c.value as number, min: c.min, max: c.max, step: c.step, onChange(v) { if (set(v)) slider.update({ value: v }); } }, { signal }); }
      }
    } catch (error) { own.stop(); status.textContent = `The player could not start: ${message(error)}`; } finally { if (!signal.aborted) button.update({ disabled: false }); }
  };
  const button = ctx.ui.mountButton(bar, { label: start, variant: "secondary", size: "sm", onClick: open }, { signal });
  signal.addEventListener("abort", () => { player?.dispose(); if (playing === own) playing = undefined; }, { once: true });
}
