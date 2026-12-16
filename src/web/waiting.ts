import type { PluginFrontendContext } from "learnharness-plugin-api";
import { PREPARE, type Progress } from "../contract.ts";
import { clock, el, message } from "./dom.ts";
const STAGE: Record<Progress["stage"], string> = { looking: "Looking for a figure in your course files", reading: "Reading the original figure", drawing: "Drawing the figure", reviewing: "Checking the figure", fixing: "Correcting the figure", done: "Figure ready", skipped: "Figure skipped", none: "No figure for this question" };
/** The line shown in the lesson while a figure is made, with the time and a skip button. */
export function registerWaiting(ctx: PluginFrontendContext) {
  ctx.registerToolRenderer({ toolName: PREPARE, mount(container, tool) {
    const doc = container.ownerDocument, root = el(doc, "div", "gf-wait"), text = el(doc, "span", "gf-stage-name"), time = el(doc, "span", "gf-clock"), actions = el(doc, "span"); text.setAttribute("role", "status"); root.append(text, time, actions); container.append(root);
    const { signal } = tool; signal.addEventListener("abort", () => root.remove(), { once: true });
    const details = (tool.output ?? tool.result?.details) as { stage?: Progress["stage"]; note?: string; seconds?: number } | undefined;
    if (tool.state === "output-error") { text.textContent = "The figure was stopped"; return; }
    if (tool.state === "output-available") { const stage = details?.stage ?? "done"; text.textContent = STAGE[stage]; if (details?.seconds !== undefined) time.textContent = clock(details.seconds); if (stage === "none" && details?.note) root.append(el(doc, "span", "gf-note", details.note)); return; }
    let startedAt = Date.now(), timer: number | undefined; const win = doc.defaultView!;
    const show = (p: Progress | null) => { if (signal.aborted) return; if (p) startedAt = p.startedAt; text.textContent = STAGE[p?.stage ?? "looking"]; time.textContent = clock((Date.now() - startedAt) / 1000); if (p && (p.stage === "done" || p.stage === "none" || p.stage === "skipped")) { win.clearInterval(timer); actions.replaceChildren(); } };
    // Live updates are not replayed, so read the current stage on mount and after a reconnect.
    const refresh = () => ctx.call<Progress | null>("progress", { toolCallId: tool.toolCallId }).then(show, () => {}); show(null); void refresh();
    const off = [ctx.onNotification(n => { const p = n.data as Progress; if (n.topic === "progress" && p.toolCallId === tool.toolCallId) show(p); }), ctx.onResync(() => void refresh())];
    timer = win.setInterval(() => { time.textContent = clock((Date.now() - startedAt) / 1000); }, 1000);
    ctx.ui.mountButton(actions, { label: "Skip the figure", variant: "outline", size: "sm", async onClick() { try { await ctx.call("skip", { toolCallId: tool.toolCallId }); } catch (error) { text.textContent = message(error); } } }, { signal });
    return () => { win.clearInterval(timer); for (const f of off) f(); };
  } });
}
