import type { PluginFrontendContext, PluginUi } from "learnharness-plugin-api";
import type { IndexStatus, LibraryInfo, ModelChoice, NoteInfo, Settings } from "../contract.ts";
import { el, message } from "./dom.ts";
import { noteList } from "./notes.ts";
interface State { settings: Settings; models: { drawer: string; reviewer: string; problem: string } }
const REPO = "https://github.com/gadmaj/go-figure";
/** A GitHub issue form with the text filled in. Nothing is sent until the learner submits it there. */
export const issue = (title: string, body: string) => `${REPO}/issues/new?${new URLSearchParams({ title, body })}`;
const link = (doc: Document, text: string, href: string) => { const a = el(doc, "a", "gf-link", text); a.href = href; a.target = "_blank"; a.rel = "noreferrer"; return a; };
const section = (root: HTMLElement, title: string, text?: string) => { const doc = root.ownerDocument, box = el(doc, "section", "gf-set"); box.append(el(doc, "h3", "", title)); if (text) box.append(el(doc, "p", "gf-help", text)); root.append(box); return box; };

/** List of folders or files with add and remove. */
function folders(box: HTMLElement, ui: PluginUi, label: string, what: "folder" | "file", get: () => string[], save: (next: string[]) => Promise<void>, signal: AbortSignal) {
  const doc = box.ownerDocument, list = el(doc, "ul", "gf-folders"), row = el(doc, "div", "gf-row"), error = el(doc, "p", "gf-status"); error.setAttribute("role", "alert"); box.append(list, row, error); let value = "";
  const attempt = async (next: string[]) => { try { await save(next); error.textContent = ""; return true; } catch (e) { error.textContent = message(e); return false; } finally { draw(); } };
  const draw = () => { list.replaceChildren(...get().map(f => { const item = el(doc, "li"); item.append(el(doc, "code", "", f)); ui.mountButton(item, { label: "Remove", variant: "ghost", size: "sm", onClick: async () => { await attempt(get().filter(x => x !== f)); } }, { signal }); return item; })); };
  const add = async () => { if (value.trim() && await attempt([...get(), value.trim()])) { value = ""; field.update({ value }); } };
  const field = ui.mountInput(row, { label, value, placeholder: what === "folder" ? "/full/path/to/folder" : "/full/path/to/formula-sheet.html", onChange(v) { value = v; field.update({ value }); } }, { signal }); row.addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); void add(); } }, { signal });
  ui.mountButton(row, { label: `Add ${what}`, variant: "secondary", onClick: add }, { signal }); draw(); return draw;
}
function libraryList(box: HTMLElement, ctx: PluginFrontendContext, get: () => Settings, save: (change: Partial<Settings>) => Promise<void>, signal: AbortSignal, manage: boolean) {
  const doc = box.ownerDocument, list = el(doc, "div", "gf-libraries"); box.append(list); let ticket = 0;
  const load = async () => {
    const mine = ++ticket; if (!list.childElementCount) list.append(el(doc, "p", "gf-help", "Checking what is installed…")); let items: LibraryInfo[]; try { items = await ctx.call<LibraryInfo[]>("libraries"); } catch (e) { list.replaceChildren(el(doc, "p", "gf-status", message(e))); return; } if (signal.aborted || mine !== ticket) return; list.replaceChildren();
    for (const l of items) {
      const row = el(doc, "div", "gf-library"), text = el(doc, "div"), side = el(doc, "div", "gf-row"); text.append(el(doc, "strong", "", l.name), el(doc, "p", "gf-help", l.error ?? `${l.description} ${l.templates.length} template${l.templates.length === 1 ? "" : "s"}. ${l.status === "Ready" ? "" : l.status}`)); if (l.folder) text.append(el(doc, "code", "", l.folder)); row.append(text, side); list.append(row);
      if (!l.error) { const toggle = ctx.ui.mountToggle(side, { label: `Use ${l.name}`, checked: l.enabled, disabled: !l.available && !l.enabled, async onChange(on) { await save({ libraries: on ? [...get().libraries, l.id] : get().libraries.filter(x => x !== l.id) }); toggle.update({ checked: on }); } }, { signal }); }
      if (manage && !l.builtin) {
        if (!l.error) side.append(link(doc, "Submit on GitHub", issue(`Add library: ${l.name}`, `**Library:** ${l.name}\n**What it draws:** ${l.description}\n**Website:** ${l.homepage ?? ""}\n**Templates:**\n${l.templates.map(t => `- ${t.title}: ${t.use}`).join("\n")}\n\nAttach the library folder as a ZIP, and say which licence it has.`)));
        ctx.ui.mountButton(side, { label: "Remove", variant: "ghost", size: "sm", async onClick() { await ctx.call("libraries.remove", { folder: l.folder }); await load(); } }, { signal });
      }
    }
  };
  void load(); return load;
}
export function registerSettings(ctx: PluginFrontendContext) {
  ctx.registerSettings(async (container, signal) => {
    const doc = container.ownerDocument, root = el(doc, "div", "gf-settings"); container.append(root); signal.addEventListener("abort", () => root.remove(), { once: true });
    let state: State; try { state = await ctx.call<State>("settings"); } catch (e) { root.append(el(doc, "p", "gf-status", message(e))); return; } if (signal.aborted) return;
    const save = async (change: Partial<Settings>) => { state.settings = await ctx.call<Settings>("settings.save", change); };

    const files = section(root, "Your course files", "go figure! looks here for a diagram that fits the question and draws a clean copy of it. A photo is shown unchanged. Files stay where they are. When one is used, its picture goes to the models you chose.");
    const toggles = el(doc, "div"); files.append(toggles);
    const rows = () => [
      { type: "toggle" as const, key: "useSources", label: "Use figures from my files", value: state.settings.useSources, async onChange(v: boolean) { await save({ useSources: v }); sourceRows.update({ rows: rows() }); } },
      { type: "toggle" as const, key: "realImages", label: "Include photos", description: "Real images, such as a photo of a robot kicking, shown as they are. Diagrams are always redrawn.", value: state.settings.realImages, async onChange(v: boolean) { await save({ realImages: v }); sourceRows.update({ rows: rows() }); } },
    ];
    const sourceRows = ctx.ui.mountSettingsRows(toggles, { rows: rows() }, { signal });
    folders(files, ctx.ui, "Course folder", "folder", () => state.settings.folders, next => save({ folders: next }), signal);
    const index = el(doc, "div", "gf-row"), count = el(doc, "span", "gf-help"), errors = el(doc, "details", "gf-errors"); count.setAttribute("role", "status"); index.append(count); files.append(index, errors);
    const showIndex = (s: IndexStatus) => { count.textContent = s.running ? `Reading file ${Math.min(s.done + 1, s.files)} of ${s.files}…` : s.updatedAt || s.figures ? `${s.figures} diagrams and ${s.photos} photos found.` : "No folder read yet."; errors.hidden = !s.errors.length; errors.replaceChildren(el(doc, "summary", "", `${s.errors.length} files could not be read`), ...s.errors.slice(0, 50).map(e => el(doc, "p", "gf-help", e))); };
    ctx.ui.mountButton(index, { label: "Read again", variant: "ghost", size: "sm", onClick: async () => showIndex(await ctx.call<IndexStatus>("index.update")) }, { signal });
    const readIndex = () => ctx.call<IndexStatus>("index").then(s => { if (!signal.aborted) showIndex(s); }, () => {}); void readIndex();

    const given = section(root, "Provided notes", "Files you are given in exams, such as a formula sheet. Questions from go figure! offer them behind an arrow named Open provided notes. HTML, PDF, Markdown, text and image files work.");
    folders(given, ctx.ui, "Provided file", "file", () => state.settings.sheets, next => save({ sheets: next }), signal);
    const builtIn = el(doc, "div"); given.append(builtIn); const seeNotes = ctx.ui.mountDisclosure(builtIn, { label: "See the built-in notes", expanded: false, onChange: expanded => seeNotes.update({ expanded }), content(inner, s) { const box = el(doc, "div", "gf-notes"); inner.append(box); void ctx.call<NoteInfo[]>("notes", { ids: "all" }).then(all => { if (!s.aborted) noteList(box, ctx, all.filter(n => !n.own), s); }, e => { box.textContent = message(e); }); } }, { signal });

    const models = section(root, "Models", "One model draws the figure by writing code. Another checks it, and reads the figures in your files first. By default these are your Cheap and Vision models from LearnHarness.");
    const problem = el(doc, "p", "gf-status", state.models.problem); models.append(problem);
    for (const [key, name, level] of [["drawer", "Draws", "low"], ["reviewer", "Checks and corrects", "medium"]] as const) {
      const row = el(doc, "div", "gf-model"), own = el(doc, "div", "gf-row"); row.append(el(doc, "strong", "", name), own); models.append(row); let inner = new AbortController();
      const draw = () => {
        inner.abort(); inner = new AbortController(); own.replaceChildren(); const chosen = state.settings[key], s = AbortSignal.any([signal, inner.signal]), set = async (v: ModelChoice | null) => { try { await save({ [key]: v }); state = await ctx.call<State>("settings"); problem.textContent = state.models.problem; } catch (e) { problem.textContent = message(e); } draw(); };
        if (!chosen) own.append(el(doc, "span", "gf-help", `${state.models[key] || "Not set"} (default, ${level} thinking)`));
        ctx.ui.mountModelPicker(own, { value: chosen ?? undefined, onChange: v => set({ ...v, thinkingLevel: level }) }, { signal: s });
        if (chosen) { ctx.ui.mountThinkingPicker(own, { model: chosen, value: chosen.thinkingLevel, onChange: v => set({ ...chosen, thinkingLevel: v }) }, { signal: s }); ctx.ui.mountButton(own, { label: "Use the default", variant: "ghost", size: "sm", onClick: () => set(null) }, { signal: s }); }
      }; draw();
    }
    const limit = el(doc, "div"); models.append(limit); const limitRows = () => [{ type: "number" as const, key: "maxSeconds", label: "Longest wait for a figure, in seconds", description: "After this, the tutor asks a question without a figure.", min: 20, max: 600, step: 10, value: state.settings.maxSeconds, async onChange(v: number) { await save({ maxSeconds: v }); limitMount.update({ rows: limitRows() }); } }], limitMount = ctx.ui.mountSettingsRows(limit, { rows: limitRows() }, { signal });

    const reuse = section(root, "Figures kept for reuse", "go figure! keeps the drawing code of up to 12 figures for each part of your course, on this computer only. Later figures in the same part can start from them."), reuseRow = el(doc, "div", "gf-row"), kept = el(doc, "span", "gf-help"); reuse.append(reuseRow); reuseRow.append(kept);
    const showKept = (n: number) => { kept.textContent = `${n} ${n === 1 ? "figure" : "figures"} kept.`; clear.update({ disabled: !n }); }, clear = ctx.ui.mountButton(reuseRow, { label: "Clear", variant: "ghost", size: "sm", async onClick() { showKept(await ctx.call<number>("shelf.clear")); } }, { signal }); void ctx.call<number>("shelf").then(showKept, () => {});

    const motion = section(root, "Animation"), motionBox = el(doc, "div"); motion.append(motionBox);
    const motionRows = () => [{ type: "toggle" as const, key: "animations", label: "Animated figures (experimental)", description: "Play a figure after you answer its question. The frame rate can vary between figures and computers. Figures already on screen change when you open them again.", value: state.settings.animations, async onChange(v: boolean) { await save({ animations: v }); motionMount.update({ rows: motionRows() }); } }], motionMount = ctx.ui.mountSettingsRows(motionBox, { rows: motionRows() }, { signal });

    const libs = section(root, "Drawing libraries", "go figure! draws with manim-web, which needs nothing installed. These add more, using programs already on your computer.");
    const reload = libraryList(libs, ctx, () => state.settings, save, signal, true);
    const add = el(doc, "div", "gf-add"); libs.append(add); add.append(el(doc, "h4", "", "Add your own"), el(doc, "p", "gf-help", "Choose a folder with a library.json file. Its scripts run on your computer with your permissions, so add only libraries you trust."));
    const row = el(doc, "div", "gf-row"), failed = el(doc, "p", "gf-status"); failed.setAttribute("role", "alert"); add.append(row, failed); let folder = "";
    const field = ctx.ui.mountInput(row, { label: "Library folder", placeholder: "/full/path/to/library", value: "", onChange(v) { folder = v; field.update({ value: v }); } }, { signal });
    ctx.ui.mountButton(row, { label: "Add library", variant: "secondary", async onClick() { try { await ctx.call("libraries.add", { folder }); state = await ctx.call<State>("settings"); folder = ""; field.update({ value: "" }); failed.textContent = ""; await reload(); } catch (e) { failed.textContent = message(e); } } }, { signal });
    const help = el(doc, "p", "gf-help"); help.append(link(doc, "How to make a library", `${REPO}/blob/main/docs/libraries.md`), " · ", link(doc, "Request a library on GitHub", issue("Library request: ", "**Library and website:**\n\n**What it should draw:**\n\n**Subject or course:**\n"))); add.append(help);
    const off = [ctx.onNotification(n => { if (n.topic === "index") showIndex(n.data as IndexStatus); }), ctx.onResync(() => void readIndex())]; return () => off.forEach(f => f());
  });
}
/** Shown once, so the learner picks course folders and drawing libraries. */
export async function firstRun(ctx: PluginFrontendContext) {
  const state = await ctx.call<State>("settings"); if (ctx.signal.aborted || state.settings.setupDone) return; const save = async (change: Partial<Settings>) => { state.settings = await ctx.call<Settings>("settings.save", change); };
  const dialog = ctx.ui.openDialog({ title: "Set up go figure!", onClose: () => save({ setupDone: true }), content(container, signal) {
    const doc = container.ownerDocument, root = el(doc, "div", "gf-settings gf-setup"); container.append(root); root.append(el(doc, "h2", "", "Set up go figure!"), el(doc, "p", "", "Questions that need a diagram will now wait for a figure that is drawn and checked for that question, and show it in the same card. Every step here is optional."));
    const files = section(root, "Where are your course files?", "Diagrams in these folders are redrawn when a question needs them."); folders(files, ctx.ui, "Course folder", "folder", () => state.settings.folders, next => save({ folders: next }), signal);
    const given = section(root, "What are you given in exams?", "For example a formula sheet. Questions offer these files behind an arrow named Open provided notes."); folders(given, ctx.ui, "Provided file", "file", () => state.settings.sheets, next => save({ sheets: next }), signal);
    const libs = section(root, "Which drawing libraries do you want?", "The built-in drawing always works. Turn on others that are installed here."); libraryList(libs, ctx, () => state.settings, save, signal, false);
    ctx.ui.mountButton(root, { label: "Done", async onClick() { await save({ setupDone: true }); dialog.dispose(); } }, { signal });
  } }, { signal: ctx.signal });
}
