import { change, controls, refusal } from "../src/web/explore.ts";
import { periodicTable } from "../src/web/notes.ts";
import type { Player } from "../src/web/player.ts";
import type { Template } from "../src/templates/types.ts";
interface Item { id: string; title: string; subject: string; use: string; moves: boolean; /** Only examples have code. */ code?: string; words?: string }
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const [examples, templates]: Item[][] = await Promise.all(["examples.json", "templates.json"].map(async f => (await fetch(f)).json())), items = [...examples!, ...templates!];
interface Note { title: string; subject: string; html: string; widget?: string; pictures: string[] }
const notes: Note[] = await (await fetch("notes.json")).json();
const NAMES: Record<string, string> = { materials: "Materials", mechanics: "Mechanics", fluids: "Fluids and aerodynamics", thermal: "Heat and thermodynamics", electrical: "Circuits and control", physics: "Physics", "linear-algebra": "Linear algebra", calculus: "Calculus and analysis", equations: "Differential equations and numerical methods", decisions: "Optimization and discrete mathematics", statistics: "Probability and statistics", geometry: "Geometry", signals: "Signals and data", "machine-learning": "Machine learning", "computer-science": "Computer science", robotics: "Robotics", further: "More engineering and mathematics" };
const subjects = Object.keys(NAMES).filter(s => items.some(i => i.subject === s));
const NOTES = "notes"; let subject = "", viewer = 0, player: Pick<Player, "toggle" | "seek" | "dispose"> | undefined;
$("count").textContent = `${examples!.length} code examples, ${templates!.length} templates and ${notes.length} notes.`;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text = "", className = "") => { const e = document.createElement(tag); e.textContent = text; e.className = className; return e; };

function list() {
  const q = $<HTMLInputElement>("search").value.trim().toLowerCase(), shown = items.filter(i => (!subject || i.subject === subject) && `${i.title} ${i.use} ${i.words ?? ""} ${NAMES[i.subject]}`.toLowerCase().includes(q));
  $("gallery").replaceChildren(...subjects.filter(s => shown.some(i => i.subject === s)).map(s => {
    const section = el("section"), grid = el("div", "", "grid"); section.append(el("h2", NAMES[s]), grid);
    for (const i of shown.filter(x => x.subject === s)) { const card = el("button", "", "card"), img = el("img"); card.type = "button"; img.src = `stills/${i.id}.png`; img.alt = ""; img.loading = "lazy"; img.width = 760; img.height = 520; card.append(img, el("strong", i.title), el("span", i.code ? "Example with code" : i.use)); card.onclick = () => { location.hash = i.id; }; grid.append(card); }
    return section;
  }));
  const found = subject && subject !== NOTES ? [] : notes.filter(n => `${n.title} ${n.subject}`.toLowerCase().includes(q));
  if (found.length) { const section = el("section"); section.append(el("h2", "Provided notes"), el("p", "Behind the Open provided notes arrow in a question. Learners can add their own sheets.", "about")); for (const n of found) { const d = el("details", "", "note"), body = el("div"); d.append(el("summary", n.title), body); d.ontoggle = () => { if (!d.open || body.childElementCount) return; if (n.widget) body.append(periodicTable(document)); const row = el("div", "", "gf-note-figures"); for (const svg of n.pictures) { const f = el("div", "", "gf-note-figure"); f.innerHTML = svg; row.append(f); } if (n.pictures.length) body.append(row); const text = el("div"); text.innerHTML = n.html; body.append(text); }; section.append(d); } $("gallery").append(section); }
  $("none").hidden = shown.length + found.length > 0;
}
$("subjects").append(...["", ...subjects, NOTES].map(s => { const b = el("button", s === NOTES ? "Notes" : s ? NAMES[s] : "All"); b.type = "button"; b.ariaPressed = String(s === subject); b.onclick = () => { subject = s; for (const x of $("subjects").children) x.ariaPressed = String(x === b); list(); }; return b; }));
$("search").oninput = list;

function close() { viewer++; player?.dispose(); player = undefined; $("stage").replaceChildren(); $("sliders").replaceChildren(); $("v-error").textContent = ""; }
/** An example is shown as its picture and code. Films were made with the gallery, so no drawing code runs in the page. */
async function example(item: Item, still: HTMLImageElement, mine: number) {
  $("v-values").textContent = item.code!; if (!item.moves) return; const [film, { playFilm }] = await Promise.all([fetch(`films/${item.id.slice(2)}.json`).then(r => r.json()), import("../src/web/film.ts")]); if (mine !== viewer) return; still.remove();
  const time = $<HTMLInputElement>("time"), play = $<HTMLButtonElement>("play"); player = playFilm($("stage"), film, item.title, (t, moving) => { time.value = String(Math.round(t * 1000)); play.textContent = moving ? "Pause" : "Play"; }); play.onclick = () => player?.toggle(); time.oninput = () => player?.seek(Number(time.value) / 1000);
}
async function open(id: string) {
  close(); const item = items.find(i => i.id === id), dialog = $<HTMLDialogElement>("viewer"); if (!item) { if (dialog.open) dialog.close(); return; }
  const mine = viewer; $("v-title").textContent = item.title; $("v-use").textContent = item.use; $("controls").hidden = !item.moves; if (!dialog.open) dialog.showModal();
  const still = el("img"); still.src = `stills/${id}.png`; still.alt = item.title; still.style.width = "100%"; $("stage").append(still); $("stage").style.aspectRatio = item.code ? "16 / 9" : ""; $("v-kind").textContent = item.code ? "Code" : "Values the model fills in"; if (item.code) { await example(item, still, mine); return; }
  const [{ createPlayer }, { findTemplate }] = await Promise.all([import("../src/web/player.ts"), import("../src/templates/index.ts")]); if (mine !== viewer) return;
  const template = findTemplate(id) as Template, time = $<HTMLInputElement>("time"), play = $<HTMLButtonElement>("play"); let values: unknown = template.example, at = template.still ?? 1;
  const start = () => { player?.dispose(); $("stage").replaceChildren(); player = createPlayer($("stage"), template, values, at, (t, playing) => { at = t; time.value = String(Math.round(t * 1000)); play.textContent = playing ? "Pause" : "Play"; }); $("v-values").textContent = JSON.stringify(values, null, 2); };
  try { start(); } catch (error) { $("stage").replaceChildren(still); $("v-error").textContent = `This browser could not start the player: ${(error as Error).message}`; return; }
  play.onclick = () => player?.toggle(); time.oninput = () => player?.seek(Number(time.value) / 1000);
  $("sliders").replaceChildren(...controls(template, values).map(c => {
    const label = el("label", "", c.kind === "boolean" ? "check" : ""), input = el("input"), name = el("span", c.label), shown = el("output", String(c.value));
    if (c.kind === "boolean") { input.type = "checkbox"; input.checked = c.value as boolean; label.append(input, name); } else { input.type = "range"; input.min = String(c.min); input.max = String(c.max); input.step = String(c.step); input.value = String(c.value); label.append(name, shown, input); }
    input.oninput = () => { const next = change(values, c.path, c.kind === "boolean" ? input.checked : Number(input.value)), no = refusal(template, next); shown.textContent = input.value; $("v-error").textContent = no ?? ""; if (no) return; try { (player as Player).update(next); values = next; $("v-values").textContent = JSON.stringify(values, null, 2); } catch (error) { $("v-error").textContent = (error as Error).message; } };
    return label;
  }));
}
$("close").onclick = () => $<HTMLDialogElement>("viewer").close();
$("viewer").addEventListener("close", () => { close(); if (location.hash) history.replaceState(null, "", location.pathname); });
$("viewer").addEventListener("click", e => { if (e.target === e.currentTarget) $<HTMLDialogElement>("viewer").close(); });
addEventListener("hashchange", () => void open(location.hash.slice(1)));
list(); if (location.hash) void open(location.hash.slice(1));
