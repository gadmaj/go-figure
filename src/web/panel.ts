import type { PluginFrontendContext } from "learnharness-plugin-api";
import type { FigureRecord } from "../contract.ts";
import { ICON, el, message } from "./dom.ts";
import { mountFigure } from "./figure.ts";
type Item = Omit<FigureRecord, "brief" | "code" | "params" | "steps">;
/** Figures beside the lesson, grouped by plan section. */
export function registerPanel(ctx: PluginFrontendContext) {
  const panel = ctx.registerSidePanel({ id: "figures", title: "Figures", mount(container, view) {
    const doc = container.ownerDocument, { signal } = view, chatId = view.surface === "session" ? view.sessionId : undefined, root = el(doc, "div", "gf-panel"), top = el(doc, "div", "gf-bar"), list = el(doc, "div"); root.append(top, list); container.append(root); signal.addEventListener("abort", () => root.remove(), { once: true });
    let all = !chatId, shown: AbortController | undefined, ticket = 0;
    if (chatId) { const which = ctx.ui.mountSegmentedControl(top, { label: "Which figures", value: "here", options: [{ value: "here", label: "This lesson" }, { value: "all", label: "All lessons" }], onChange(value) { all = value === "all"; which.update({ value }); void load(); } }, { signal }); }
    const load = async () => {
      const mine = ++ticket; let items: Item[]; try { items = await ctx.call<Item[]>("figures", all ? {} : { chatId }); } catch (error) { if (!signal.aborted) list.replaceChildren(el(doc, "p", "gf-status", message(error))); return; }
      if (signal.aborted || mine !== ticket) return; shown?.abort(); shown = new AbortController(); const inner = AbortSignal.any([signal, shown.signal]); list.replaceChildren();
      if (!items.length) { list.append(el(doc, "p", "gf-status", "Figures appear here after the tutor uses one in a question.")); return; }
      const sections = new Map<string, Item[]>(); for (const i of items) sections.set(i.section, [...sections.get(i.section) ?? [], i]);
      for (const [name, group] of sections) {
        list.append(el(doc, "h3", "gf-section", name));
        for (const item of group) {
          const box = el(doc, "section", "gf-item"), head = el(doc, "div", "gf-item-head"), body = el(doc, "div"); head.append(el(doc, "strong", "", item.title)); box.append(head, body); list.append(box);
          void mountFigure(body, ctx, item.id, { signal: inner, unlocked: item.answered });
          if (item.answered) { let asked = false; const remove = ctx.ui.mountButton(head, { label: "Delete", variant: "ghost", size: "sm", async onClick() { if (!asked) { asked = true; remove.update({ label: "Delete for good?", variant: "destructive" }); return; } await ctx.call("figure.delete", { id: item.id }); } }, { signal: inner }); }
          else head.append(el(doc, "span", "gf-note", "Waiting for your answer"));
        }
      }
    };
    const off = [ctx.onNotification(n => { if (n.topic === "figures" || n.topic === "progress" && (n.data as { stage: string }).stage === "done") void load(); }), ctx.onResync(() => void load())]; void load();
    return () => { shown?.abort(); for (const f of off) f(); };
  } });
  ctx.registerAction({ id: "figures", name: "Figures", icon: ICON, run(action) { panel.open(action.placement === "top-bar" && action.surface === "session" ? action.surfaceTarget : undefined); } });
  ctx.placeAction({ id: "figures-bar", actionId: "figures", location: "top-bar", sessions: ["teaching", "practice"] });
}
