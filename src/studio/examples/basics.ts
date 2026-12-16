import { example } from "./types.ts";
export const basics = [
  example("damped-oscillation", "Damped oscillation with its decay envelope", "vibrations second order ODE underdamped free response mass spring damper envelope period log decrement", String.raw`
const zeta = param("damping ratio", 0.12, {min: 0.02, max: 0.8, step: 0.02}), wn = 3;
const ax = axes({x: [0, 10, 2], y: [-1, 1, 0.5], xLabel: "time $t$ (s)", yLabel: "displacement $x$ (cm)"});
const wd = wn * sqrt(1 - zeta ** 2), x = t => exp(-zeta * wn * t) * cos(wd * t);
ax.plot(t => exp(-zeta * wn * t), {color: "muted", dash: true, width: 3});
ax.plot(t => -exp(-zeta * wn * t), {color: "muted", dash: true, width: 3});
ax.plot(x, {color: "blue"});
const T = 2 * PI / wd;
ax.dot(T, x(T), {label: "A"}); ax.dot(2 * T, x(2 * T), {label: "B"});
ax.note("e^{-\\zeta\\omega_n t}", 1.1, exp(-zeta * wn * 1.1), "up-right", {color: "muted"});`),
  example("simply-supported-beam", "Simply supported beam with a point load and a distributed load", "statics free body diagram reactions shear force bending moment mechanics of materials beam supports", String.raw`
beam([-5, 0], [5, 0]);
pin([-5, -0.12], {label: "A", side: "left"}); roller([5, -0.12], {label: "B", side: "right"});
arrow([-2, 2], [-2, 0.12], {color: "yellow"}); note("P", [-2, 2], "up", {color: "yellow"});
load([1, 0.12], [5, 0.12], {w1: 1, w2: 1, label: "w_0"});
dim([-5, -1.5], [-2, -1.5], "a"); dim([-2, -1.5], [1, -1.5], "b"); dim([1, -1.5], [5, -1.5], "c");`),
  example("feedback-loop", "Closed-loop control system with controller, plant and sensor", "controls block diagram feedback transfer function closed loop gain summing junction", String.raw`
const sum = sumNode([-4.4, 1], ["+", "-"]), C = block("Controller\n$C(s)$", [-1.9, 1]), G = block("Plant\n$G(s)$", [1.7, 1]), H = block("Sensor\n$H(s)$", [0, -1.7]);
connect([-6.6, 1], sum, {label: "R(s)"}); connect(sum, C, {label: "E(s)"}); connect(C, G, {label: "U(s)"}); connect(G, [5.8, 1], {label: "Y(s)"});
dot([4.4, 1], {color: "white"});
connect([4.4, 1], H, {via: [[4.4, -1.7]]}); connect(H, sum, {via: [[-4.4, -1.7]]});`),
  example("cylinder-potential-flow", "Potential flow around a circular cylinder", "fluid dynamics aerodynamics inviscid streamlines stagnation points pressure coefficient d'Alembert", String.raw`
const R = 1.3, inside = (x, y) => x * x + y * y < R * R * 1.001;
const flow = (x, y) => { const r2 = x * x + y * y, a = R * R / r2; return [1 - a * (x * x - y * y) / r2, -2 * a * x * y / r2]; };
streams(flow, linspace(-3.6, 3.6, 17).map(y => [-6.9, y]), {stop: inside});
circle([0, 0], R, {fill: "#333333", fillOpacity: 1});
dot([-R, 0], {color: "red", label: "S_1", side: "left"}); dot([R, 0], {color: "red", label: "S_2", side: "right"}); dot([0, R], {label: "T", side: "up"});
arc([0, 0], 0.6, 180, 120, {arrow: true, color: "yellow", label: "\\theta"}); dashed([0, 0], [-R, 0]);
arrow([-6.8, 3.85], [-5.4, 3.85], {color: "yellow", label: "U_\\infty"});`),
  example("markov-chain", "Three-state Markov chain with transition probabilities", "stochastic process Markov chains transition matrix states recurrent transient operations research", String.raw`
graph({1: [-4, 0.8], 2: [0, -1.8], 3: [4, 0.8]}, [[1, 1, 0.5], [1, 2, 0.5], [2, 1, 0.25], [2, 3, 0.75], [3, 3, 0.6], [3, 2, 0.4]], {directed: true, r: 0.5, fontSize: 0.5, center: [0, -0.4], colors: {1: "yellow"}});
words("start", [-4, 2.9], {color: "yellow"}); arrow([-4, 2.6], [-4, 2], {color: "yellow"});`),
  example("surface-gradient", "Surface z = f(x, y) with a path of steepest descent", "multivariable calculus nonlinear optimization gradient descent surface 3D partial derivatives", String.raw`
const f = (x, y) => 0.35 * (x * x + 2 * y * y), s = space({azimuth: 40, elevation: 28, scale: 1.25, center: [0, -2]});
s.graph(f, {x: [-2, 2], y: [-1.6, 1.6], color: "teal"}); s.axes(2.7, ["x", "y", "z"]);
let p = [1.9, 1.4]; const path3 = [[...p, f(...p)]];
for (let i = 0; i < 14; i++) { p = [p[0] - 0.25 * 0.7 * p[0], p[1] - 0.25 * 1.4 * p[1]]; path3.push([...p, f(...p)]); }
s.curve(path3, {color: "yellow", width: 5}); s.dot(path3[0], {label: "start", side: "up"}); s.dot([0, 0, 0], {color: "red"});`),
];
