import { example } from "./types.ts";
/** Circuits, electronics, controls, signals and digital logic. */
export const electrical = [
  example("resistor-network", "Two-loop resistor circuit with currents", "circuits kirchhoff voltage law current law mesh analysis node voltage series parallel resistors dc", String.raw`
const y1 = 2, y0 = -2; source([-5, y0], [-5, y1], {label: "12 V", side: "left"}); resistor([-5, y1], [-0.5, y1], {label: "R_1 = 4\\,\\Omega"}); resistor([-0.5, y1], [-0.5, y0], {label: "R_2 = 6\\,\\Omega", side: "right"});
resistor([-0.5, y1], [4.5, y1], {label: "R_3 = 3\\,\\Omega"}); source([4.5, y0], [4.5, y1], {label: "5 V", side: "right"}); line([-5, y0], [4.5, y0]); ground([-0.5, y0]); dot([-0.5, y1], {color: "white", label: "a", side: "up"});
for (const [x, n] of [[-2.9, "i_1"], [2.6, "i_2"]]) arc([x, 0], 0.7, 150, -120, {arrow: true, color: "yellow"}), tex(n, [x, 0], {color: "yellow"});`),
  example("rc-circuit", "RC circuit with its charging curve", "circuits transient first order capacitor charging time constant switch step response", String.raw`
source([-6, -1.6], [-6, 1.6], {kind: "battery", label: "V_0", side: "left"}); toggle([-6, 1.6], [-4.4, 1.6], {label: "t = 0"}); resistor([-4.4, 1.6], [-2, 1.6], {label: "R"}); capacitor([-2, 1.6], [-2, -1.6], {label: "C", side: "left"}); line([-6, -1.6], [-2, -1.6]); note("+", [-1.7, 0.4], "right"); note("-", [-1.7, -0.4], "right"); tex("v_C", [-1.2, 0]);
const ax = axes({x: [0, 5, 1], y: [0, 1.2, 0.5], box: [0.6, -2.2, 5.6, 4], xLabel: "$t / RC$", yLabel: "$v_C / V_0$"}); ax.hline(1, {color: "muted"}); ax.plot(t => 1 - exp(-t), {color: "yellow"}); ax.dashed([0, 0], [1, 1]); ax.dot(1, 1 - exp(-1), {color: "red"});`),
  example("rlc-circuit", "Series RLC circuit driven by an AC source", "circuits resonance impedance phasor resistor inductor capacitor ac natural frequency", String.raw`
const x = 4, y = 2; source([-x, y], [-x, -y], {kind: "ac", label: "v(t)", side: "left"}); resistor([-x, y], [0.2, y], {label: "R"}); inductor([0.2, y], [x, y], {label: "L"}); capacitor([x, y], [x, -y], {label: "C", side: "right"}); line([x, -y], [-x, -y]);
arc([0, 0], 1, 150, -120, {arrow: true, color: "yellow"}); tex("i(t)", [0, 0], {color: "yellow"});`),
  example("phasors", "Phasor diagram of a series RLC circuit", "circuits phasor impedance phase angle leading lagging power factor reactance ac steady state", String.raw`
const VR = 3.4, VL = 3, VC = 1.1, O = [-3, -1.2], at = (x, y) => [O[0] + x, O[1] + y]; line(at(-1, 0), at(6.5, 0), {color: "grid"}); line(at(0, -1.8), at(0, 4), {color: "grid"});
arrow(O, at(VR, 0), {color: "red", label: "V_R", side: "down"}); arrow(O, at(0, VL), {color: "blue", label: "V_L", side: "left"}); arrow(O, at(0, -VC), {color: "green", label: "V_C", side: "left"}); arrow(at(VR, 0), at(VR, VL - VC), {color: "teal", label: "V_L - V_C", side: "right"}); arrow(O, at(VR, VL - VC), {color: "yellow", label: "V"}); angle(O, at(1, 0), at(VR, VL - VC), "\\phi", {r: 1});
arrow(at(4.6, 0), at(5.9, 0), {color: "white", label: "I"});`),
  example("inverting-amplifier", "Inverting operational amplifier", "electronics op-amp inverting amplifier gain feedback virtual ground ideal", String.raw`
const A = opamp([1, 0], {scale: 1.5}), m = A.minus, o = A.out, n = [-1.4, m[1]]; resistor([-5, m[1]], n, {label: "R_1"}); line(n, m); dot(n, {color: "white"}); line(n, [n[0], 2.6]); resistor([n[0], 2.6], [3.4, 2.6], {label: "R_2"}); line([3.4, 2.6], [3.4, o[1]]); line(o, [5.4, o[1]]); dot([3.4, o[1]], {color: "white"});
line(A.plus, [-1.4, A.plus[1]]); line([-1.4, A.plus[1]], [-1.4, -1.6]); ground([-1.4, -1.6]); ring([-5, m[1]], {label: "v_{in}", side: "left"}); ring([5.4, o[1]], {label: "v_{out}", side: "right"});`),
  example("rectifier", "Half-wave rectifier with input and output voltage", "electronics diode rectifier ripple capacitor filter ac to dc waveform", String.raw`
source([-6.2, 1.4], [-6.2, -1.4], {kind: "ac", label: "v_s", side: "left"}); diode([-6.2, 1.4], [-3.6, 1.4], {label: "D"}); resistor([-1.6, 1.4], [-1.6, -1.4], {label: "R", side: "right"}); capacitor([-3.6, 1.4], [-3.6, -1.4], {label: "C", side: "left"}); line([-3.6, 1.4], [-1.6, 1.4]); line([-6.2, -1.4], [-1.6, -1.4]);
const ax = axes({x: [0, 3, 1], y: [-2.2, 1.2], box: [0.9, -2, 5.3, 3.9], xLabel: "$t/T$", yLabel: "v", yTicks: []}); ax.plot(t => sin(2 * PI * t), {color: "muted", dash: true}); let v = 0; const out = linspace(0, 3, 600).map(t => { v = max(sin(2 * PI * t), v * exp(-0.005 / 1.2)); return [t, v]; }); ax.curve(out, {color: "yellow"}); ax.legend([["$v_s$", "muted"], ["$v_{out}$", "yellow"]], "down-right");`),
  example("logic-circuit", "Logic circuit of a half adder", "digital logic gates boolean algebra xor and adder combinational truth table computer engineering", String.raw`
const X = gate("xor", [0, 1.4]), N = gate("and", [0, -1.4]); for (const [p, y] of [[X.a, "A"], [X.b, "B"]]) { line([-5, p[1]], p); note(y, [-5, p[1]], "left"); }
path([[-3, X.a[1]], [-3, N.a[1]], N.a], {color: "white"}); path([[-2, X.b[1]], [-2, N.b[1]], N.b], {color: "white"}); dot([-3, X.a[1]], {color: "white"}); dot([-2, X.b[1]], {color: "white"});
line(X.out, [3, X.out[1]], {label: "S", side: "right"}); line(N.out, [3, N.out[1]], {label: "C", side: "right"});`),
  example("step-response", "Step response of a second-order system", "controls second order system overshoot settling time rise time peak time damping ratio natural frequency transient", String.raw`
const z = param("damping ratio", 0.3, {min: 0.1, max: 0.9, step: 0.05}), w = 2, wd = w * sqrt(1 - z * z), y = t => 1 - exp(-z * w * t) * (cos(wd * t) + z / sqrt(1 - z * z) * sin(wd * t)), tp = PI / wd;
const ax = axes({x: [0, 12, 2], y: [0, 1.8, 0.5], xLabel: "time $t$ (s)", yLabel: "$y(t)$"}); ax.hline(1.02, {color: "muted", width: 1.5}); ax.hline(0.98, {color: "muted", width: 1.5}); ax.plot(y, {color: "blue"});
ax.vline(tp, {to: y(tp)}); ax.dot(tp, y(tp)); doubleArrow(ax.at(tp, 1), ax.at(tp, y(tp)), {color: "red", label: "M_p", side: "right"}); ax.note("t_p", tp, 0, "up-right"); tell("overshoot", 100 * (y(tp) - 1), "%, peak time", tp, "s, settling time", 4 / (z * w), "s");`),
  example("bode-plot", "Bode magnitude and phase plot", "controls frequency response bode gain margin phase margin crossover transfer function poles decibel", String.raw`
// G(s) = 50 / (s (s + 1)(s + 10)) written with real arithmetic
const mag = w => 20 * log10(50 / (w * hypot(1, w) * hypot(10, w))), ph = w => -90 - deg(atan(w)) - deg(atan(w / 10)); const wc = root(mag, 0.1, 20), wp = root(w => ph(w) + 180, 0.5, 50);
const a = axes({x: [0.1, 100], y: [-80, 60, 20], logX: true, box: [-5, 0.4, 11, 3.2], xLabel: "", yLabel: "gain (dB)"}), b = axes({x: [0.1, 100], y: [-270, -90, 45], logX: true, box: [-5, -3.2, 11, 3], xLabel: "$\\omega$ (rad/s)", yLabel: "phase (deg)"});
a.plot(mag, {color: "blue"}); a.hline(0, {color: "muted"}); b.plot(ph, {color: "orange"}); b.hline(-180, {color: "muted"}); a.dot(wc, 0); b.dot(wp, -180, {color: "red"}); a.vline(wc, {color: "yellow"}); b.vline(wc, {color: "yellow"}); tell("gain crossover", wc, "rad/s, phase margin", 180 + ph(wc), "deg, gain margin", -mag(wp), "dB");`),
  example("bode-asymptotes", "Bode magnitude of a first-order system with its straight-line approximation", "controls frequency response bode gain magnitude asymptote straight-line approximation corner break frequency transfer function decibel decade low-pass filter", String.raw`
// G(s) = 40 / (s + 4). The approximation comes from the same numbers: flat up to the corner, then -20 dB for each decade
const K = 40, p = 4, exact = w => 20 * log10(K / hypot(p, w)), straight = w => 20 * log10(K / max(p, w));
const ax = axes({x: [0.1, 1000], y: [-40, 30, 10], logX: true, xLabel: "$\\omega$ (rad/s)", yLabel: "gain (dB)"});
ax.plot(straight, {color: "yellow", dash: true, width: 3}); ax.plot(exact, {color: "blue"}); ax.hline(0, {color: "muted"});
ax.legend([["exact", "blue"], ["straight-line approximation", "yellow"]], "up-right"); tell("low-frequency gain", exact(0), "dB, corner", p, "rad/s, exact gain there", exact(p), "dB");`),
  example("root-locus", "Root locus of a third-order system", "controls root locus poles zeros stability gain breakaway asymptotes closed loop", String.raw`
// Poles of s(s+2)(s+4) + K = 0: one real root by bisection, the pair from the remaining quadratic
const pairs = K => { const r = root(s => s * (s + 2) * (s + 4) + K, -14, -4 + 1e-9), b = 6 + r, c = 8 + r * b, d = b * b / 4 - c; return [r, -b / 2, d]; };
const ax = axes({x: [-8, 3, 1], y: [-5, 5, 1], cross: true, equal: true, xLabel: "Re", yLabel: "Im", grid: false}), Ks = linspace(0.001, 1, 300).map(t => 150 * t ** 3);
ax.curve(Ks.map(K => [pairs(K)[0], 0]), {color: "blue"}); const split = Ks.filter(K => pairs(K)[2] >= 0), loose = Ks.filter(K => pairs(K)[2] < 0), bp = -2 + 2 / sqrt(3); ax.line([0, 0], [bp, 0], {color: "red"}); ax.line([-2, 0], [bp, 0], {color: "green"});
for (const s of [1, -1]) ax.curve([[bp, 0], ...loose.map(K => { const [, x, d] = pairs(K); return [x, s * sqrt(-d)]; })], {color: s > 0 ? "red" : "green", arrow: 0.7});
for (const p of [0, -2, -4]) { const [x, y] = ax.at(p, 0); line([x - 0.14, y - 0.14], [x + 0.14, y + 0.14], {color: "yellow"}); line([x - 0.14, y + 0.14], [x + 0.14, y - 0.14], {color: "yellow"}); } tell("breakaway point", bp, "marginal gain K = 48");`),
  example("nyquist", "Nyquist plot with the critical point", "controls nyquist stability criterion encirclement gain margin phase margin open loop frequency response", String.raw`
// G = 4 / (s + 1)^3
const G = w => { const r = 4 / hypot(1, w) ** 3, a = -3 * atan(w); return [r * cos(a), r * sin(a)]; }; const ax = axes({x: [-2, 5, 1], y: [-3, 3, 1], cross: true, equal: true, xLabel: "Re", yLabel: "Im"});
ax.curve(t => G(tan(t)), {range: [0, PI / 2 - 1e-4], color: "blue", arrow: [0.3, 0.7]}); ax.curve(t => { const [x, y] = G(tan(t)); return [x, -y]; }, {range: [0, PI / 2 - 1e-4], color: "blue", dash: true}); ax.circle([0, 0], 1, {color: "muted", width: 2, dash: true}); ax.dot(-1, 0, {color: "red", label: "-1", side: "up-left"}); tell("real axis crossing", G(sqrt(3))[0]);`),
  example("sampling", "Sampled signal and the alias it could be", "signals sampling nyquist rate aliasing discrete time digital signal processing sine", String.raw`
const f = 0.9, fs = 1, ax = axes({x: [0, 10, 1], y: [-1.4, 1.4, 1], xLabel: "time (s)", yLabel: "x(t)"}); ax.plot(t => sin(2 * PI * f * t), {color: "blue", samples: 900}); ax.plot(t => sin(2 * PI * (f - fs) * t), {color: "red", dash: true});
for (let n = 0; n <= 10; n++) { ax.line([n, 0], [n, sin(2 * PI * f * n / fs)], {color: "yellow", width: 2.5}); ax.dot(n, sin(2 * PI * f * n / fs)); }`),
  example("fourier-spectrum", "Square wave, its partial sum and its line spectrum", "signals fourier series harmonics spectrum gibbs phenomenon square wave frequency domain", String.raw`
const N = param("harmonics", 5, {min: 1, max: 25, step: 2}), odd = linspace(1, 25, 13).filter(n => n <= N), a = axes({x: [0, 2, 0.5], y: [-1.5, 1.5, 0.5], box: [-6, -2, 5.4, 4.4], xLabel: "$t/T$", yLabel: "x(t)"});
a.curve([[0, 1], [0.5, 1], [0.5, -1], [1, -1], [1, 1], [1.5, 1], [1.5, -1], [2, -1]], {color: "muted"}); a.plot(t => sum(odd.map(n => 4 / (n * PI) * sin(2 * PI * n * t))), {color: "yellow", samples: 500});
const b = axes({x: [0, 12, 1], y: [0, 1.4, 0.5], box: [1, -2, 5.4, 4.4], xLabel: "harmonic $n$", yLabel: "$|b_n|$"}); for (const n of [1, 3, 5, 7, 9, 11]) { b.line([n, 0], [n, 4 / (n * PI)], {color: n <= N ? "yellow" : "muted", width: 5}); b.dot(n, 4 / (n * PI), {color: n <= N ? "yellow" : "muted"}); }`),
  example("convolution", "Convolution of two pulses, with the overlap shaded", "signals systems convolution integral impulse response LTI overlap graphical", String.raw`
const t = param("t", 1.2, {min: 0, max: 3, step: 0.1}), x = s => s >= 0 && s <= 1 ? 1 : 0, h = s => s >= 0 && s <= 2 ? exp(-s) : 0, y = u => integrate(s => exp(-(u - s)), max(0, u - 2), min(1, u));
const a = axes({x: [-2, 4, 1], y: [0, 1.4, 0.5], box: [-5.5, 0.5, 11, 2.8], xLabel: "\\tau", yLabel: ""}), b = axes({x: [-2, 4, 1], y: [0, 0.8, 0.4], box: [-5.5, -3, 11, 2.4], xLabel: "t", yLabel: "y(t)"}); a.curve([[-2, 0], [0, 0], [0, 1], [1, 1], [1, 0], [4, 0]], {color: "blue"}); a.plot(s => h(t - s), {color: "red", from: t - 2, to: t}); a.line([t, 0], [t, 1], {color: "red"}); a.area(s => h(t - s), max(0, t - 2), min(1, t), {color: "yellow", fillOpacity: 0.5});
a.legend([["$x(\\tau)$", "blue"], ["$h(t-\\tau)$", "red"]]); b.plot(u => u <= 0 || u >= 3 ? 0 : y(u), {color: "green"}); b.dot(t, t <= 0 || t >= 3 ? 0 : y(t));`),
  example("electric-field", "Field lines and equipotentials of a dipole", "electromagnetics electric field dipole coulomb potential equipotential charge field lines", String.raw`
const q = [[-1.8, 0, 1], [1.8, 0, -1]], E = (x, y) => q.reduce((s, [a, b, c]) => { const r = hypot(x - a, y - b) ** 3 + 1e-6; return [s[0] + c * (x - a) / r, s[1] + c * (y - b) / r]; }, [0, 0]), V = (x, y) => sum(q.map(([a, b, c]) => c / (hypot(x - a, y - b) + 0.02)));
const ax = plane(6, {numbers: false, grid: false, xLabel: "", yLabel: ""}); ax.contour(V, [-1, -0.5, -0.25, 0, 0.25, 0.5, 1], {color: "muted", width: 2, n: 120});
streams(E, linspace(15, 345, 12).map(a => polar(ax.at(-1.8, 0), 0.4, a)), {length: 14, stop: (x, y) => dist2(x, y) < 0.1 || abs(x) > 6.8 || abs(y) > 3.8, color: "yellow"}); function dist2(x, y) { const p = ax.at(1.8, 0); return hypot(x - p[0], y - p[1]) - 0.3; }
circle(ax.at(-1.8, 0), 0.35, {color: "red", fill: "red", label: "+"}); circle(ax.at(1.8, 0), 0.35, {color: "blue", fill: "blue", label: "-"});`),
  example("solenoid", "Magnetic field of a solenoid", "electromagnetics magnetic field ampere's law solenoid current coil flux inductance", String.raw`
const xs = linspace(-3, 3, 9); for (const x of xs) { circle([x, 1.2], 0.2, {color: "orange", fill: "paper", fillOpacity: 1, z: 2}); dot([x, 1.2], {color: "orange", r: 0.06, z: 3}); circle([x, -1.2], 0.2, {color: "orange", fill: "paper", fillOpacity: 1, z: 2}); for (const s of [-1, 1]) line([x - 0.12, -1.2 - 0.12 * s], [x + 0.12, -1.2 + 0.12 * s], {color: "orange", width: 2.5, z: 3}); }
// Current out of the page on top and into it below: by the right-hand rule the field inside points right.
arrow([-6.2, 0], [6.2, 0], {color: "blue", width: 3}); for (const s of [1, -1]) for (const [h, w, r] of [[0.35, 2.7, 6], [0.75, 2, 4.9]]) smooth([[0, h * s], [3, h * s], [r - 0.6, (h + 0.35) * s], [r, 1.6 * s], [r - 1, (w + 0.1) * s], [0, (w + 0.5) * s], [1 - r, (w + 0.1) * s], [-r, 1.6 * s], [0.6 - r, (h + 0.35) * s], [-3, h * s], [0, h * s]], {color: "blue", width: 3, arrow: [0.02, 0.5]});
note("\\mathbf{B}", [6.2, 0], "right", {color: "blue"}); dim([-3, -1.65], [3, -1.65], "\\ell", {side: "down"}); note("I", [3.2, 1.2], "right", {color: "orange"});`),
];
