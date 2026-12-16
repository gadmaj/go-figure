// Time, pass rate and cost of making figures with real models. Uses your own API key:
//   npx tsx tools/benchmark.ts <out folder> <provider/drawer> <provider/reviewer> [first|second|both]
import fs from "node:fs";
import path from "node:path";
import { completeSimple, getModel } from "@earendil-works/pi-ai/compat";
import { initPng, toPng } from "../src/draw/png.ts";
import { builtin, problems } from "../src/server/catalogue.ts";
import { json, makeFigure, type Ask } from "../src/server/pipeline.ts";
import { REVIEWER, reviewRequest, type Brief } from "../src/server/prompts.ts";
import { renderSvg } from "../src/templates/types.ts";
const [out = "bench", drawer = "anthropic/claude-haiku-5-5", reviewer = "anthropic/claude-sonnet-5-5", set = "both"] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
await initPng(() => fs.readFileSync("node_modules/@resvg/resvg-wasm/index_bg.wasm"));
const BRIEFS: (Brief & { none?: true })[] = [
  { brief: "Lead-tin phase diagram. Mark an alloy of 30 wt% Sn at 200 C, with its tie line. Label the phase fields.", question: "What is the composition of the liquid in this alloy?", hide: ["the compositions at the ends of the tie line"] },
  { brief: "Cubic unit cell with the (1 1 0) plane shaded and axes x, y, z. Do not print the indices.", question: "What are the Miller indices of the shaded plane?", hide: ["the indices (110)"] },
  { brief: "FCC unit cell showing all atoms.", question: "How many atoms belong to this cell?", hide: ["the number of atoms", "the coordination number"] },
  { brief: "A ball launched at 20 m/s at 45 degrees from the ground. Show the path and the velocity vectors, with no air drag.", question: "Where is the speed smallest?", hide: ["speed values"] },
  { brief: "A 5 kg block at rest on a ramp at 30 degrees, showing its weight and the normal force as arrows.", question: "Which way does friction act, and why?", hide: ["any friction arrow"] },
  { brief: "Left Riemann sum with 4 rectangles for f(x) = x^2 from 0 to 2.", question: "Is the left sum larger or smaller than the integral?", hide: ["the value of the sum", "the value of the integral"] },
  { brief: "The 2D linear map with matrix [[1, 1], [0, 1]] shown on the grid, with the images of the basis vectors i and j.", question: "What is the determinant of this map?", hide: ["the determinant"] },
  { brief: "Tangent line to f(x) = x^3 - 3x at x = 2.", question: "Estimate the slope of the tangent.", hide: ["the slope value"] },
  { brief: "Binary search for 23 in the sorted array 2, 5, 8, 12, 16, 23, 38, 56.", question: "Which element is compared second?" },
  { brief: "Fully connected neural network with 3 inputs, one hidden layer of 4 units and 2 outputs.", question: "How many weights does the network have, without biases?", hide: ["the number of weights"] },
  { brief: "Fourier series approximation of a square wave using the first 3 nonzero terms.", question: "What happens next to the jump when more terms are added?" },
  { brief: "Right hand for the cross product a × b, with a along the index finger and b along the middle finger.", question: "What does the thumb show?", hide: ["the arrow and name on the thumb"] },
  { brief: "The complex number 3 + 4i drawn as a point on the complex plane.", question: "What is its modulus?", hide: ["the modulus 5"] },
  { brief: "Anatomical cross-section of the human heart with its four chambers labelled.", question: "Which chamber has the thickest wall?", none: true },
];
/** A second set, written after the templates were tuned on the first one. */
const HELD_OUT: typeof BRIEFS = [
  { brief: "Engineering stress-strain curve of a ductile aluminium alloy: modulus 70 GPa, yield strength 270 MPa, tensile strength 310 MPa, strain at fracture 0.15.", question: "What happens after the highest point?" },
  { brief: "X-rays reflecting from two crystal planes at an angle theta, with the spacing d and the extra path marked but not named.", question: "How long is the extra path in total?", hide: ["d sin(theta)"] },
  { brief: "Carbon concentration against depth for steel with 0.2 wt% C, held at a surface concentration of 1.0 wt% C, D = 1.6e-11 m^2/s, after 5 hours and 20 hours.", question: "How much deeper does the same concentration reach after four times as long?", hide: ["the depth ratio"] },
  { brief: "Creep curve with its three stages, names left out.", question: "In which stage is the creep rate constant?", hide: ["the stage names"] },
  { brief: "The plane (2 1 0) in a cubic unit cell, with the axes and where it cuts them.", question: "Why does it never cut the z axis?" },
  { brief: "Area under sin(x) between 0 and pi.", question: "Estimate the shaded area.", hide: ["the value 2"] },
  { brief: "Eigenvectors of the matrix [[2, 1], [1, 2]] before and after the map.", question: "What are the eigenvalues?", hide: ["the eigenvalues 1 and 3"] },
  { brief: "Breadth-first search on a small undirected graph with nodes A to F starting at A: edges A-B, A-C, B-D, C-D, D-E, E-F.", question: "Which nodes are two steps from A?", hide: ["the level numbers or colours by level"] },
  { brief: "Insert the keys 12, 25, 35, 26 into a hash table of size 10 using key mod 10 with chaining.", question: "Which keys collide?" },
  { brief: "Normal distribution with mean 70 and standard deviation 8, shaded between 62 and 78.", question: "About what share of values is shaded?", hide: ["the 68 percent value"] },
  { brief: "Object 30 cm in front of a converging thin lens with focal length 10 cm, with the principal rays.", question: "Is the image upright or inverted?" },
  { brief: "Two-link planar robot arm with link lengths 1.0 and 0.8, joint angles 30 and 45 degrees.", question: "Where is the end of the arm?", hide: ["the end point's coordinates"] },
  { brief: "Gradient descent on f(x) = x^2 starting at x = 4 with a learning rate of 0.1, showing the first steps.", question: "Why do the steps get shorter?" },
  { brief: "Circuit diagram of an inverting op-amp with two resistors.", question: "What is the gain?", none: true },
];
/** Correct briefs with a wrong figure. The checker must reject every one. */
const WRONG: { brief: Brief; template: string; change(v: any): void }[] = [
  { brief: { brief: "Left Riemann sum with 4 rectangles for f(x) = x^2 from 0 to 2.", question: "Is it an underestimate?" }, template: "riemann-sum", change: v => Object.assign(v, { f: { type: "polynomial", coefficients: [0, 0, 1] }, domain: { min: 0, max: 2.5 }, a: 0, b: 2, rectangles: 4, rule: "right" }) },
  { brief: { brief: "Left Riemann sum with 4 rectangles for f(x) = x^2 from 0 to 2.", question: "How wide is each rectangle?" }, template: "riemann-sum", change: v => Object.assign(v, { f: { type: "polynomial", coefficients: [0, 0, 1] }, domain: { min: 0, max: 2.5 }, a: 0, b: 2, rectangles: 6, rule: "left" }) },
  { brief: { brief: "Lead-tin phase diagram with an alloy of 30 wt% Sn at 200 C and its tie line.", question: "Which phases are present?" }, template: "pb-sn-phase-diagram", change: v => Object.assign(v, { temperature: 240, alloys: [{ composition: 30, name: "alloy" }] }) },
  { brief: { brief: "Lead-tin phase diagram with an alloy of 40 wt% Sn at 150 C. Name the fields except the one the alloy is in.", question: "What are the compositions of the two phases?", hide: ["the compositions at the ends of the tie line"] }, template: "pb-sn-phase-diagram", change: v => Object.assign(v, { temperature: 150, alloys: [{ composition: 40, name: "alloy" }], showTieLine: true, showEndValues: true }) },
  { brief: { brief: "Right hand for the cross product a × b.", question: "Which finger shows a?" }, template: "right-hand-rule", change: v => Object.assign(v, { rule: "curl" }) },
];
const spec = (name: string) => { const [provider, id] = name.split("/") as [string, string], m = getModel(provider as never, id as never) as Parameters<typeof completeSimple>[0] | undefined; if (!m) throw new Error(`Unknown model ${name}.`); return m; }, models = { drawer: spec(drawer), reviewer: spec(reviewer) };
let spent = 0;
const ask: Ask = async (who, systemPrompt, messages, signal) => {
  const reply = await completeSimple(models[who], { systemPrompt, messages: messages.map(m => ({ role: "user" as const, timestamp: Date.now(), content: [{ type: "text" as const, text: m.role === "user" ? m.text : `Your earlier reply was:\n${m.text}` }, ...(m.png ? [{ type: "image" as const, mimeType: "image/png", data: Buffer.from(m.png).toString("base64") }] : [])] })) }, { reasoning: who === "drawer" ? "low" : "medium", signal });
  if (reply.stopReason === "error" || reply.stopReason === "aborted") throw new Error(reply.errorMessage ?? "The call failed."); spent += reply.usage.cost.total; return { text: reply.content.flatMap(c => c.type === "text" ? [c.text] : []).join(""), cost: reply.usage.cost.total };
};
const rows = await Promise.all((set === "first" ? BRIEFS : set === "second" ? HELD_OUT : [...BRIEFS, ...HELD_OUT]).map(async (b, i) => {
  const started = Date.now(); let result: Awaited<ReturnType<typeof makeFigure>>; try { result = await makeFigure(b, { ask, modelName: w => models[w].id, entries: builtin, draw: async (e, v) => { const svg = renderSvg(e.template!, v as never); return { svg, png: toPng(svg) }; }, sources: async () => [], progress() {} }, AbortSignal.timeout(120000)); } catch (error) { result = { ok: false, reason: (error as Error).message, steps: [] }; }
  const name = `${String(i + 1).padStart(2, "0")}`; if (result.ok) fs.writeFileSync(path.join(out, `${name}.png`), result.picture.png);
  return { name, brief: b.brief, expected: b.none ? "none" : "figure", ok: result.ok, template: result.ok ? result.entry!.id : result.reason, seconds: (Date.now() - started) / 1000, cost: result.steps.reduce((n, s) => n + (s.cost ?? 0), 0), steps: result.steps.map(s => ({ name: s.name, seconds: s.seconds, note: s.note })) };
}));
for (const r of rows) console.log(`${r.name} ${r.ok ? "figure" : "none  "} ${r.seconds.toFixed(1).padStart(5)} s  $${r.cost.toFixed(4)}  ${r.template}  [${r.steps.map(s => `${s.name} ${s.seconds.toFixed(1)}`).join(", ")}]`);
const save = (caught: { caught: boolean; problems: unknown }[]) => fs.writeFileSync(path.join(out, "results.json"), JSON.stringify({ drawer, reviewer, rows, caught, spent }, null, 2));
save([]);
const caught = set === "second" ? [] : await Promise.all(WRONG.map(async (w, i) => { const entry = builtin.find(e => e.id === w.template)!, values = structuredClone(entry.example); w.change(values); const bad = problems(entry, values); if (bad.length) throw new Error(`${w.template}: ${bad}`); const png = toPng(renderSvg(entry.template!, values as never)); fs.writeFileSync(path.join(out, `wrong-${i + 1}.png`), png); const r = json((await ask("reviewer", REVIEWER, [{ role: "user", text: reviewRequest(w.brief), png }], AbortSignal.timeout(90000))).text); return { caught: r.ok !== true, problems: r.problems }; }));
save(caught);
for (const [i, c] of caught.entries()) console.log(`wrong-${i + 1} ${c.caught ? "caught" : "MISSED"}  ${JSON.stringify(c.problems ?? "")}`);
const times = rows.filter(r => r.ok).map(r => r.seconds).sort((a, b) => a - b); console.log(`as expected ${rows.filter(r => r.ok === (r.expected === "figure")).length}/${rows.length}, median ${times[times.length >> 1]?.toFixed(1)} s, longest ${times.at(-1)?.toFixed(1)} s, wrong figures caught ${caught.filter(c => c.caught).length}/${caught.length}, total $${spent.toFixed(3)}`);
