import { example } from "./types.ts";
/** Thermodynamics, power and cooling cycles, and heat transfer. */
export const thermal = [
  example("carnot-pv", "Carnot cycle on a p-v diagram", "thermodynamics carnot isothermal adiabatic reversible heat engine efficiency work ideal gas", String.raw`
const R = 0.287, Th = 600, Tc = 300, k = 1.4, v1 = 0.2, v2 = 0.5, f = (Th / Tc) ** (1 / (k - 1)), v3 = v2 * f, v4 = v1 * f, p = (T, v) => R * T / v;
const ax = axes({x: [0, 3.2, 0.5], y: [0, 950, 200], xLabel: "$v$ (m³/kg)", yLabel: "$p$ (kPa)"});
ax.plot(v => p(Th, v), {from: v1, to: v2, color: "red", arrow: 0.5}); ax.plot(v => p(Th, v2) * (v2 / v) ** k, {from: v2, to: v3, color: "white", arrow: 0.4});
ax.curve(t => { const v = v3 + (v4 - v3) * t; return [v, p(Tc, v)]; }, {color: "blue", arrow: 0.5}); ax.curve(t => { const v = v4 + (v1 - v4) * t; return [v, p(Tc, v4) * (v4 / v) ** k]; }, {color: "white", arrow: 0.6});
[[v1, p(Th, v1)], [v2, p(Th, v2)], [v3, p(Tc, v3)], [v4, p(Tc, v4)]].forEach(([x, y], i) => ax.dot(x, y, {label: String(i + 1), side: ["up-right", "up-right", "up-right", "down-left"][i]})); ax.legend([["$T_H$ = 600 K", "red"], ["$T_C$ = 300 K", "blue"]]);`),
  example("rankine-ts", "Ideal Rankine cycle on a T-s diagram with the saturation dome", "thermodynamics rankine steam power plant cycle turbine boiler condenser pump saturation quality superheat entropy", String.raw`
const p1 = 10, p2 = 8000, s1 = water.state({p: p1, x: 0}), s3 = water.state({p: p2, T: 500}), s4 = water.state({p: p1, s: s3.s}), T2 = s1.T + 0.4;
const ax = axes({x: [0, 9, 1], y: [0, 600, 100], xLabel: "$s$ (kJ/kg K)", yLabel: "$T$ (°C)"}); ax.curve(water.dome("s", "T"), {color: "muted"});
ax.curve(water.isobar(p2, "s", "T", {from: T2, to: 500}), {color: "red", arrow: [0.2, 0.6]}); ax.line([s3.s, s3.T], [s4.s, s4.T], {color: "yellow", arrow: 0.5}); ax.line([s4.s, s4.T], [s1.s, s1.T], {color: "blue", arrow: 0.5});
ax.dot(s1.s, s1.T, {label: "1", side: "down-left"}); ax.dot(s1.s, T2, {label: "2", side: "up-left"}); ax.dot(s3.s, s3.T, {label: "3", side: "up"}); ax.dot(s4.s, s4.T, {label: "4", side: "down-right"});
tell("h1", s1.h, "h3", s3.h, "h4", s4.h, "kJ/kg, quality at 4", s4.x);`),
  example("power-plant", "Schematic of a steam power plant", "thermodynamics rankine cycle components boiler turbine condenser pump work heat flow schematic", String.raw`
const B = exchanger([0, 2.4], {label: "boiler", w: 3, h: 1, color: "red"}), T = turbine([4.2, 0], {}), C = exchanger([0, -2.4], {label: "condenser", w: 3, h: 1, color: "blue"}), P = pump([-4.2, 0], {});
connect(B, T, {via: [[4.2, 2.4]]}); connect(T, C, {via: [[4.2, -2.4]]}); connect(C, P, {via: [[-4.2, -2.4]]}); connect(P, B, {via: [[-4.2, 2.4]]});
arrow([1.1, 3.8], [1.1, 2.95], {color: "red", label: "q_{in}", side: "right"}); arrow([1.1, -2.95], [1.1, -3.8], {color: "blue", label: "q_{out}", side: "right"}); arrow([4.85, 0], [6.2, 0], {label: "w_t"}); arrow([-6.2, 0], [-4.65, 0], {label: "w_p", side: "left"});
[[-4.2, 1.5, "2", "left"], [4.2, 1.5, "3", "right"], [4.2, -1.5, "4", "right"], [-4.2, -1.5, "1", "left"]].forEach(([x, y, n, side]) => note(n, [x, y], side, {color: "green"})); words("turbine", [2.8, 0]); words("pump", [-3.2, 0]);`),
  example("otto-pv", "Ideal Otto cycle on a p-v diagram", "thermodynamics otto gasoline engine compression ratio isentropic constant volume heat addition efficiency piston", String.raw`
const r = param("compression ratio", 8, {min: 5, max: 12, step: 1}), k = 1.4, p1 = 100, T1 = 300, T3 = 2500, T2 = T1 * r ** (k - 1), p2 = p1 * r ** k, p3 = p2 * T3 / T2, p4 = p3 / r ** k;
const ax = axes({x: [0, 1.15, 0.2], y: [0, p3 * 1.1], xLabel: "$v / v_1$", yLabel: "$p$ (kPa)"}), a = 1 / r;
ax.curve(t => { const v = 1 + (a - 1) * t; return [v, p1 / v ** k]; }, {color: "blue", arrow: 0.6}); ax.line([a, p2], [a, p3], {color: "red", arrow: 0.5}); ax.plot(v => p3 * (a / v) ** k, {from: a, to: 1, color: "yellow", arrow: 0.5}); ax.line([1, p4], [1, p1], {color: "teal", arrow: 0.75});
ax.dot(1, p1, {label: "1", side: "right"}); ax.dot(a, p2, {label: "2", side: "left"}); ax.dot(a, p3, {label: "3", side: "up"}); ax.dot(1, p4, {label: "4", side: "up-right"}); tell("thermal efficiency", 1 - r ** (1 - k));`),
  example("diesel-pv", "Ideal Diesel cycle on a p-v diagram", "thermodynamics diesel engine cutoff ratio constant pressure heat addition compression ratio", String.raw`
const r = 16, rc = 2.2, k = 1.4, a = 1 / r, p2 = r ** k, p4 = rc ** k; const ax = axes({x: [0, 1.1, 0.2], y: [0, 55, 10], xLabel: "$v / v_1$", yLabel: "$p / p_1$"});
ax.curve(t => { const v = 1 + (a - 1) * t; return [v, v ** -k]; }, {color: "blue", arrow: 0.7}); ax.line([a, p2], [rc * a, p2], {color: "red", arrow: 0.6}); ax.plot(v => p2 * (rc * a / v) ** k, {from: rc * a, to: 1, color: "yellow", arrow: 0.45}); ax.line([1, p4], [1, 1], {color: "teal"});
ax.dot(1, 1, {label: "1", side: "right"}); ax.dot(a, p2, {label: "2", side: "left"}); ax.dot(rc * a, p2, {label: "3", side: "up-right"}); ax.dot(1, p4, {label: "4", side: "up-right"});`),
  example("brayton-ts", "Ideal and real Brayton cycle on a T-s diagram", "thermodynamics brayton gas turbine jet engine compressor turbine isentropic efficiency pressure ratio regeneration", String.raw`
const k = 1.4, cp = 1.005, rp = 8, T1 = 300, T3 = 1300, e = rp ** ((k - 1) / k), T2s = T1 * e, T4s = T3 / e, T2 = T1 + (T2s - T1) / 0.8, T4 = T3 - 0.85 * (T3 - T4s), s = (T, hot) => cp * log(T / T1) - (hot ? 0.287 * log(rp) : 0);
const ax = axes({x: [-0.1, 1.2, 0.2], y: [200, 1400, 200], xLabel: "$s - s_1$ (kJ/kg K)", yLabel: "$T$ (K)"});
ax.curve(T => [s(T, true), T], {range: [T2s, T3], color: "red", arrow: 0.55}); ax.curve(t => { const T = T4 + (T1 - T4) * t; return [s(T, false), T]; }, {color: "blue", arrow: 0.5});
ax.dashed([0, T1], [0, T2s], {color: "white"}); ax.dashed([s(T3, true), T3], [s(T4s, false), T4s], {color: "white"}); ax.line([0, T1], [s(T2, true), T2], {color: "yellow", arrow: 0.6}); ax.line([s(T3, true), T3], [s(T4, false), T4], {color: "yellow", arrow: 0.6});
for (const [x, y, n, side] of [[0, T1, "1", "left"], [0, T2s, "2s", "left"], [s(T2, true), T2, "2", "right"], [s(T3, true), T3, "3", "up"], [s(T4s, false), T4s, "4s", "left"], [s(T4, false), T4, "4", "right"]]) ax.dot(x, y, {label: n, side}); tell("T2", T2, "T4", T4, "K");`),
  example("refrigeration-ph", "Vapour-compression refrigeration cycle on a p-h diagram", "thermodynamics refrigerator heat pump coefficient of performance evaporator condenser throttle compressor enthalpy", String.raw`
// Sketch with a smooth dome: h in kJ/kg against log p
const ax = axes({x: [50, 500, 50], y: [80, 6000], logY: true, xLabel: "$h$", yLabel: "$p$ (log scale)", numbers: false, grid: false}); const top = 4000, hf = p => 260 - 165 * sqrt(log(top / p) / log(40)), hg = p => 260 + 155 * (log(top / p) / log(40)) ** 0.42, ps = linspace(0, 1, 60).map(t => 100 * 40 ** (1 - (1 - t) ** 2));
ax.curve([...ps.map(p => [hf(p), p]), ...ps.slice().reverse().map(p => [hg(p), p])], {color: "muted"}); const L = 250, H = 1500, h1 = hg(L), h3 = hf(H), h2 = h1 + 48;
ax.line([h1, L], [h2, H], {color: "yellow", arrow: 0.5}); ax.line([h2, H], [h3, H], {color: "red", arrow: 0.5}); ax.line([h3, H], [h3, L], {color: "white", arrow: 0.5}); ax.line([h3, L], [h1, L], {color: "blue", arrow: 0.5});
ax.dot(h1, L, {label: "1", side: "down-right"}); ax.dot(h2, H, {label: "2", side: "right"}); ax.dot(h3, H, {label: "3", side: "up-left"}); ax.dot(h3, L, {label: "4", side: "down-left"});`),
  example("water-tv", "T-v diagram of water with lines of constant pressure", "thermodynamics pure substance phase change saturated liquid vapour superheated critical point property diagram", String.raw`
const ax = axes({x: [0.001, 10], y: [0, 500, 100], logX: true, xLabel: "$v$ (m³/kg)", yLabel: "$T$ (°C)", xTicks: [-3, -2, -1, 0, 1].map(k => [10 ** k, "10^{" + k + "}"])}); ax.curve(water.dome("v", "T"), {color: "yellow"});
for (const [p, n, c] of [[100, "100 kPa", "blue"], [1000, "1 MPa", "green"], [10000, "10 MPa", "red"]]) { ax.curve(water.isobar(p, "v", "T", {from: 20, to: 480}), {color: c}); const s = water.state({p, T: 400}); ax.note(n, s.v, 400, "left", {color: c, size: 0.32}); }
ax.dot(water.critical.v, water.critical.T, {color: "white", label: "critical point", side: "up"});`),
  example("heat-engine", "Heat engine and refrigerator between two reservoirs", "thermodynamics second law heat engine heat pump reservoir efficiency COP energy balance", String.raw`
const machine = (x, name, flip) => {
  rect([x, 2.7], 3.4, 0.9, {fill: "red", color: "red", label: "T_H"}); rect([x, -2.7], 3.4, 0.9, {fill: "blue", color: "blue", label: "T_C"}); circle([x, 0], 0.9, {fill: "#333333", fillOpacity: 1, label: name});
  const go = (a, b, s) => flip ? arrow(b, a, s) : arrow(a, b, s); go([x, 2.2], [x, 0.95], {color: "red", label: "Q_H", side: "left", width: 7}); go([x, -0.95], [x, -2.2], {color: "blue", label: "Q_C", side: "left", width: 6}); go([x + 0.95, 0], [x + 2.5, 0], {color: "yellow", label: "W", side: "right", width: 6});
}; machine(-3.8, "HE", false); machine(2.8, "R", true);`),
  example("piston-process", "Gas in a piston-cylinder and its process on a p-V diagram", "thermodynamics boundary work polytropic isothermal expansion closed system first law piston", String.raw`
piston([-4.2, 0], 2.6, 4, {level: 0.45}); arrow([-4.2, 0.9], [-4.2, 2.6], {color: "green", label: "W", side: "right"}); arrow([-4.2, -3.1], [-4.2, -2.15], {color: "red", label: "Q", side: "right"}); words("gas", [-4.2, -1.2]);
const ax = axes({x: [0, 5], y: [0, 5], xLabel: "V", yLabel: "p", numbers: false, grid: false, box: [-0.6, -2.4, 6.6, 5.2]}), n = 1.3, f = v => 4 / v ** n; ax.plot(f, {from: 1, to: 4, color: "yellow", arrow: 0.5}); ax.area(f, 1, 4, {color: "blue", fillOpacity: 0.25});
ax.dot(1, 4, {label: "1", side: "up"}); ax.dot(4, f(4), {label: "2", side: "up"}); ax.note("p V^n = c", 1.9, f(1.9), "up-right", {color: "yellow"});`),
  example("composite-wall", "Conduction through a layered wall with its resistance network", "heat transfer conduction thermal resistance composite wall convection temperature profile series network", String.raw`
const L = [0.1, 0.05, 0.15], kk = [0.8, 0.04, 1.2], h1 = 10, h2 = 25, Ti = 20, To = -10, R = [1 / h1, ...L.map((l, i) => l / kk[i]), 1 / h2], q = (Ti - To) / sum(R);
const T = [Ti]; R.forEach(r => T.push(T.at(-1) - q * r)); const X = [-3, -1, 0, 3], Y = t => -0.6 + (t - To) / (Ti - To) * 3.4, col = ["orange", "yellow", "muted"];
for (const i of [0, 1, 2]) { polygon([[X[i], -0.8], [X[i + 1], -0.8], [X[i + 1], 3.4], [X[i], 3.4]], {color: "muted", width: 2, fill: col[i], fillOpacity: 0.15}); note("k_" + (i + 1), [(X[i] + X[i + 1]) / 2, 3.4], "up"); }
path(linspace(-5.5, -3, 40).map(x => [x, Y(Ti - (Ti - T[1]) * exp((x + 3) / 0.4))]), {color: "red"}); path([[-3, Y(T[1])], [-1, Y(T[2])], [0, Y(T[3])], [3, Y(T[4])]], {color: "red"}); path(linspace(3, 5.5, 40).map(x => [x, Y(To + (T[4] - To) * exp((3 - x) / 0.4))]), {color: "red"});
note("T_i, h_1", [-5, Y(Ti)], "down"); note("T_o, h_2", [5, Y(To)], "up"); arrow([-6.6, 1.2], [-5.3, 1.2], {label: "q''"});
const xs = [-5.2, -3, -1, 0.9, 3, 5.2], n = ["1/h_1", "L_1/k_1", "L_2/k_2", "L_3/k_3", "1/h_2"]; n.forEach((t, i) => resistor([xs[i], -2.4], [xs[i + 1], -2.4], {label: t, side: "down", size: 0.34})); xs.forEach(x => dot([x, -2.4], {color: "white"})); tell("heat flux", q, "W/m2");`),
  example("fin", "Straight fin with its temperature along the length", "heat transfer extended surface fin efficiency convection conduction temperature distribution", String.raw`
wall([-4.6, 1.9], {length: 2.6}); rect([-0.6, 1.9], 8, 0.8, {fill: "orange", fillOpacity: 0.3, color: "orange"}); note("T_b", [-4.7, 3], "left", {color: "red"}); for (const x of linspace(-3.6, 2.6, 5)) arrow([x, 2.4], [x, 3.2], {color: "lightblue", width: 2.5}); note("h, T_\\infty", [3.4, 3], "right", {color: "lightblue"}); arrow([-4.4, 1.9], [-3, 1.9], {color: "red", label: "q_f", side: "down"});
const ax = axes({x: [0, 1], y: [0, 1], box: [-4.6, -3, 8, 3.7], xLabel: "$x/L$", yLabel: "$\\theta/\\theta_b$"}); for (const [m, c] of [[1, "red"], [2, "yellow"], [4, "blue"]]) ax.plot(x => cosh(m * (1 - x)) / cosh(m), {color: c}); ax.legend([["$mL$ = 1", "red"], ["$mL$ = 2", "yellow"], ["$mL$ = 4", "blue"]], "down-left");`),
  example("heat-exchanger", "Temperatures along a parallel-flow and a counterflow heat exchanger", "heat transfer heat exchanger LMTD counterflow parallel flow effectiveness NTU hot cold stream", String.raw`
const plot = (x0, name, cold, dir) => { const ax = axes({x: [0, 1], y: [20, 100, 20], box: [x0, -2, 5.2, 4.4], xLabel: "length", yLabel: "$T$ (°C)", xTicks: []}); ax.curve(x => [x, cold.hot(x)], {color: "red", arrow: 0.5}); ax.curve(x => dir > 0 ? [x, cold.cold(x)] : [1 - x, cold.cold(1 - x)], {color: "blue", arrow: 0.5}); words(name, [x0 + 2.6, 2.9]); return ax; };
plot(-6, "parallel flow", {hot: x => 60 + 30 * exp(-2 * x), cold: x => 56 - 30 * exp(-2 * x)}, 1); const k = 0.5, d = x => 24 * exp(-k * x); plot(1.2, "counterflow", {hot: x => 90 - 40 * (1 - exp(-k * x)) / (1 - exp(-k)), cold: x => 90 - 40 * (1 - exp(-k * x)) / (1 - exp(-k)) - d(x)}, -1);`),
  example("lumped-cooling", "Cooling of a small body by the lumped capacitance method", "heat transfer transient conduction lumped capacitance biot number time constant newton's law of cooling exponential", String.raw`
const tau = param("time constant (s)", 60, {min: 20, max: 150, step: 10}), T = t => 25 + 175 * exp(-t / tau); const ax = axes({x: [0, 300, 50], y: [0, 220, 50], xLabel: "time $t$ (s)", yLabel: "$T$ (°C)"});
ax.hline(25, {label: "T_\\infty", color: "lightblue"}); ax.plot(T, {color: "red"}); ax.dashed([0, 200], [tau, 25], {color: "muted"}); ax.vline(tau, {to: T(tau), label: "", color: "yellow"}); ax.dot(tau, T(tau), {label: "t = \\tau", side: "up-right"}); tell("T at tau", T(tau));`),
  example("blackbody-spectrum", "Blackbody spectra at three temperatures", "heat transfer radiation planck law wien displacement stefan-boltzmann emissive power wavelength", String.raw`
const E = (l, T) => 3.742e8 / (l ** 5 * (exp(14388 / (l * T)) - 1)) / 1e6; const ax = axes({x: [0, 4, 0.5], y: [0, 45, 10], xLabel: "wavelength $\\lambda$ ($\\mu$m)", yLabel: "$E_{b\\lambda}$ (MW/m² µm)"}); ax.region([[0.4, 0], [0.7, 0], [0.7, 45], [0.4, 45]], {color: "yellow", fillOpacity: 0.12, label: "visible"});
for (const [T, c] of [[5000, "lightblue"], [4000, "yellow"], [3000, "red"]]) { ax.plot(l => l < 0.05 ? 0 : E(l, T) * (T === 5000 ? 1 : 1), {from: 0.05, color: c}); const m = 2898 / T; ax.dot(m, E(m, T), {color: c}); } ax.legend([["5000 K", "lightblue"], ["4000 K", "yellow"], ["3000 K", "red"]]);`),
  example("plate-conduction", "Steady temperature in a plate with one hot edge", "heat transfer two-dimensional conduction laplace equation isotherms separation of variables boundary conditions", String.raw`
const T = (x, y) => sum([1, 3, 5, 7, 9, 11, 13].map(n => 4 / (n * PI) * sin(n * PI * x) * sinh(n * PI * y) / sinh(n * PI))); const ax = axes({x: [0, 1, 0.25], y: [0, 1, 0.25], equal: true, xLabel: "$x/L$", yLabel: "$y/L$", grid: false});
ax.heat(T, {range: [0, 1], n: 34}); ax.contour(T, [0.1, 0.25, 0.5, 0.75], {color: "white", labels: true, width: 2}); ax.note("T = 1", 0.5, 1, "up", {color: "red"}); ax.note("T = 0", 1, 0.5, "right", {color: "lightblue"});`),
];
