import { example } from "./types.ts";
/** Fluid mechanics, aerodynamics and gas dynamics. */
export const fluids = [
  example("hydrostatic-gate", "Water pressure on a vertical gate", "fluid mechanics hydrostatics pressure distribution resultant force centre of pressure hinge dam gate", String.raw`
const top = 2, H = 4; polygon([[-6.5, top], [0, top], [0, top - H], [-6.5, top - H]], {width: 0, fill: "blue", fillOpacity: 0.25});
line([-6.5, top], [0, top], {color: "lightblue"}); hatch([-6.5, top - H], [5, top - H], {side: "down"}); line([0, top + 0.6], [0, top - H], {width: 8});
for (const t of linspace(0.15, 1, 7)) arrow([-2.4 * t, top - H * t], [-0.08, top - H * t], {color: "red", width: 3});
line([0, top], [-2.4, top - H], {color: "red", width: 2.5}); note("\\rho g H", [-2.4, top - H], "up-left", {color: "red"});
const y = top - 2 * H / 3; arrow([3, y], [0.12, y], {color: "yellow", label: "F", side: "right"}); dim([1.4, top - H], [1.4, y], "a", {side: "right"}); dim([-5.6, top - H], [-5.6, top], "H");`),
  example("manometer", "U-tube manometer between two vessels", "fluid mechanics pressure difference manometer height density mercury hydrostatics", String.raw`
const w = 0.5, U = [[-2, 2], [-2, -2.4], [2, -2.4], [2, 2]];
circle([-3.6, 2], 1, {fill: "blue", fillOpacity: 0.25, label: "A"}); circle([3.6, 2], 1, {fill: "blue", fillOpacity: 0.25, label: "B"});
pipe([[-2.65, 2], ...U, [2.65, 2]], w, {fill: "blue", fillOpacity: 0.2}); pipe([[-2, -1.3], [-2, -2.4], [2, -2.4], [2, 0.5]], w - 0.06, {color: "orange", fill: "orange", fillOpacity: 0.6});
dashed([-2, -1.3], [4.6, -1.3]); dashed([2, 0.5], [4.6, 0.5]); dim([4.2, -1.3], [4.2, 0.5], "h", {side: "right"});
note("\\rho_m", [0, -2.65], "down", {color: "orange"}); note("\\rho", [-1.75, 0.4], "right", {color: "blue"});`),
  example("venturi", "Venturi meter with the levels in two tubes", "fluid mechanics bernoulli continuity venturi throat flow rate pressure drop piezometer", String.raw`
const r = t => 1.1 - 0.6 * exp(-(((t - 0.5) / 0.16) ** 2)), y0 = -1.2; duct(r, {from: [-6, y0], to: [6, y0], fill: "blue", fillOpacity: 0.25});
const tube = (x, top, level, n) => { const b = y0 + r((x + 6) / 12); pipe([[x, b], [x, top]], 0.36); polygon([[x - 0.17, b], [x + 0.17, b], [x + 0.17, level], [x - 0.17, level]], {width: 0, fill: "blue", fillOpacity: 0.5}); note(n, [x, y0 - 1.1], "down"); dot([x, y0], {color: "white"}); };
tube(-4, 3.3, 2.6, "1"); tube(0, 3.3, 0.7, "2");
dashed([-4, 2.6], [1.6, 2.6]); dashed([0, 0.7], [1.6, 0.7]); dim([1.3, 0.7], [1.3, 2.6], "h", {side: "right"});
arrow([-6.4, y0], [-5.1, y0], {label: "V_1"}); arrow([0.3, y0], [2.1, y0], {label: "V_2"});`),
  example("pipe-velocity-profile", "Laminar and turbulent velocity profiles in a pipe", "fluid mechanics viscous flow poiseuille reynolds number no-slip parabolic profile power law mean velocity", String.raw`
const R = 1.5, draw = (x, f, name, color) => {
  for (const s of [-1, 1]) line([x - 0.6, s * R], [x + 4.4, s * R], {width: 5}); dashed([x - 0.6, 0], [x + 4.4, 0], {width: 2});
  for (const k of [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9]) arrow([x, k * R], [x + f(abs(k)), k * R], {color, width: 3});
  path([...linspace(-1, 1, 121).map(k => [x + f(abs(k)), k * R])], {color}); line([x, -R], [x, R], {color: "muted"}); words(name, [x + 1.9, -2.3]);
};
draw(-5.8, k => 3.2 * (1 - k * k), "laminar", "blue"); draw(1.2, k => 2.4 * max(0, 1 - k) ** (1 / 7) * 0.98, "turbulent", "orange");
dim([-6.8, 0], [-6.8, R], "R"); note("u(r)", [-3, 0.8], "up-right", {color: "blue"});`),
  example("boundary-layer", "Laminar boundary layer on a flat plate with velocity profiles", "fluid mechanics aerodynamics viscous flat plate boundary layer thickness wall shear blasius displacement", String.raw`
const y0 = -2, d = x => 0.62 * sqrt(x), L = 10.5, X = -5; hatch([X, y0], [X + L, y0], {side: "down"});
path(linspace(0, 1, 60).map(t => [X + L * t * t, y0 + d(L * t * t)]), {dash: true, color: "yellow"}); note("\\delta(x)", [X + 8.8, y0 + d(8.8)], "up", {color: "yellow"});
for (const [x, n] of [[2.2, "x_1"], [6.4, "x_2"]]) {
  const h = d(x), u = s => 1.5 * (1.5 * min(s, 1) - 0.5 * min(s, 1) ** 3); line([X + x, y0], [X + x, y0 + 1.7 * h], {color: "muted", width: 2});
  for (const s of [0.2, 0.4, 0.6, 0.8, 1, 1.3]) arrow([X + x, y0 + s * h], [X + x + u(s), y0 + s * h], {color: "blue", width: 2.5});
  path(linspace(0, 1.6, 40).map(s => [X + x + u(s), y0 + s * h]), {color: "blue"}); note(n, [X + x, y0 - 0.2], "down");
}
for (const y of [0.8, 1.6, 2.4]) arrow([-6.9, y], [-5.4, y], {color: "lightblue"}); note("U_\\infty", [-6.1, 2.4], "up", {color: "lightblue"}); dim([X, -3.3], [X + L, -3.3], "L");`),
  example("pump-system-curve", "Pump curve and system curve with the operating point", "fluid mechanics turbomachinery pump head flow rate system curve operating point efficiency NPSH", String.raw`
const pump = Q => 42 - 0.011 * Q * Q, sys = Q => 12 + 0.009 * Q * Q, Q0 = root(Q => pump(Q) - sys(Q), 1, 60);
const ax = axes({x: [0, 60, 10], y: [0, 50, 10], xLabel: "flow rate $Q$ (L/s)", yLabel: "head $H$ (m)"});
ax.plot(pump, {color: "blue", label: "pump", side: "up"}); ax.plot(sys, {color: "red", label: "system", side: "down"});
ax.dashed([Q0, 0], [Q0, pump(Q0)]); ax.dashed([0, pump(Q0)], [Q0, pump(Q0)]); ax.dot(Q0, pump(Q0)); tell("operating point Q =", Q0, "L/s, H =", pump(Q0), "m");`),
  example("draining-tank", "Tank that drains through a hole near the bottom", "fluid mechanics torricelli bernoulli free jet tank orifice control volume unsteady", String.raw`
const t = tank([-2.5, 0.3], 4, 4.4, {level: 0.8, open: true}), y = -1.4; hatch([-5.4, -1.95], [6, -1.95], {side: "down"});
line([-0.5, y - 0.18], [-0.5, y + 0.18], {color: "paper", width: 8});
smooth(linspace(0, 1, 12).map(k => [-0.5 + 3.6 * k, y - 0.5 * k * k]), {color: "blue", width: 9}); arrow([-0.4, y + 0.25], [1.1, y + 0.25], {label: "V"});
const s = t.surface[1]; dot([-2.5, s], {label: "1", side: "up"}); dot([-0.5, y], {label: "2", side: "left"});
dim([-5.1, y], [-5.1, s], "h"); arrow([2.6, 1.8], [2.6, 0.8], {color: "muted", label: "g"}); note("p_{atm}", [-2.5, s], "up-left", {gap: 0.5});`),
  example("jet-on-vane", "Water jet turned by a curved vane, with its control volume", "fluid mechanics momentum equation control volume force on vane jet deflection reaction", String.raw`
const c = [0, 1.6], th = 60, r1 = 1.9, r2 = 2.35, p = (r, a) => polar(c, r, a);
const jet = [[-5.5, c[1] - r2], ...linspace(-90, -90 + th, 20).map(a => p(r2, a))], end = polar(jet.at(-1), 2.4, th), back = polar(end, r2 - r1, th + 90);
polygon([...jet, end, back, ...linspace(-90 + th, -90, 20).map(a => p(r1, a)), [-5.5, c[1] - r1]], {width: 2, color: "lightblue", fill: "blue", fillOpacity: 0.4});
path(linspace(-100, -90 + th, 20).map(a => p(r2 + 0.06, a)), {width: 9, color: "white"});
arrow([-5.3, -0.53], [-3.6, -0.53], {label: "V_1, A_1"}); arrow(polar(end, 0.2, th), polar(end, 1.5, th), {label: "V_2"});
rect([0.4, 0.6], 5.4, 4.2, {dash: true, color: "red"}); words("control volume", [-1.2, 2.45], {color: "red"});
const q = p(r2, -60); dashed(p(r2, -90 + th), [4.6, p(r2, -90 + th)[1]]); angle(p(r2, -90 + th), [5, p(r2, -90 + th)[1]], end, "\\theta", {r: 0.8}); arrow([q[0] + 0.1, q[1] - 0.1], [q[0] + 1.2, q[1] - 1.2], {color: "green", label: "F"});`),
  example("couette-flow", "Flow between a fixed and a moving plate", "fluid mechanics viscous couette poiseuille shear stress no-slip lubrication velocity profile pressure gradient", String.raw`
const h = 3, y0 = -1.5, u = k => 3.2 * (k + 0.9 * k * (1 - k)); hatch([-5, y0], [5, y0], {side: "down"}); line([-5, y0 + h], [5, y0 + h], {width: 8});
arrow([1.6, y0 + h + 0.5], [3.6, y0 + h + 0.5], {label: "U"}); line([-2.5, y0], [-2.5, y0 + h], {color: "muted"});
for (const k of linspace(0.1, 1, 9)) arrow([-2.5, y0 + k * h], [-2.5 + u(k), y0 + k * h], {color: "blue", width: 3});
path(linspace(0, 1, 40).map(k => [-2.5 + u(k), y0 + k * h]), {color: "blue", label: "u(y)", side: "right"}); dim([-4.2, y0], [-4.2, y0 + h], "h");
arrow([4.2, y0 + 0.3], [4.2, y0 + 1.3], {color: "muted", label: "y"});`),
  example("moody-chart", "Friction factor against Reynolds number", "fluid mechanics moody chart colebrook friction factor relative roughness laminar turbulent pipe head loss", String.raw`
const cole = (Re, e) => { let f = 0.02; for (let i = 0; i < 30; i++) f = 1 / (2 * log10(e / 3.7 + 2.51 / (Re * sqrt(f)))) ** 2; return f; };
const ax = axes({x: [600, 1e8], y: [0.008, 0.1], logX: true, logY: true, xLabel: "Reynolds number $Re$", yLabel: "friction factor $f$", xTicks: [3, 4, 5, 6, 7, 8].map(k => [10 ** k, "10^" + k]), yTicks: [0.01, 0.02, 0.03, 0.05, 0.1].map(v => [v, String(v)])});
ax.plot(Re => 64 / Re, {from: 640, to: 2300, color: "yellow"});
for (const [e, c] of [[0.05, "red"], [0.01, "orange"], [0.001, "green"], [0.0001, "teal"], [1e-7, "blue"]]) ax.plot(Re => cole(Re, e), {from: 4000, color: c});
ax.note("\\epsilon/D = 0.05", 3e7, 0.0716, "up", {color: "red", size: 0.32}); ax.note("smooth", 2e6, cole(2e6, 1e-7), "down-left", {color: "blue", size: 0.32}); ax.note("laminar", 1100, 0.058, "right", {color: "yellow", size: 0.32});`),
  example("vortex-flow", "Velocity around a free and a forced vortex", "fluid mechanics aerodynamics vorticity circulation rankine vortex rotational irrotational streamlines", String.raw`
const c = [-3.6, 0]; for (const r of [0.6, 1.2, 1.8, 2.4]) circle(c, r, {color: "muted", width: 2, dash: true});
for (const r of [0.6, 1.2, 1.8, 2.4]) { const v = r < 1.2 ? r / 1.2 : 1.2 / r; arrow([c[0] + r, 0], [c[0] + r, 1.5 * v], {color: "blue", width: 3.5}); }
dot(c, {color: "white"}); arc(c, 2.8, 110, 160, {arrow: true, color: "yellow", label: "\\Gamma"});
const ax = axes({x: [0, 4], y: [0, 1.2], xLabel: "$r/a$", yLabel: "$v_\\theta / v_{max}$", box: [1, -2.2, 5.4, 4.6]});
ax.plot(r => r < 1 ? r : 1 / r, {color: "blue"}); ax.vline(1, {color: "muted"});`),

  // ---- aerodynamics
  example("airfoil-forces", "Airfoil with lift, drag, chord and angle of attack", "aerodynamics lift drag normal axial force angle of attack camber chord quarter chord moment", String.raw`
const a = 10, f = airfoil({naca: "4412", chord: 6, center: [0, 0], alpha: a, fill: "blue", fillOpacity: 0.25}), q = f.quarter;
dashed(f.nose, f.tail, {color: "muted"}); dashed([f.tail[0] - 7.6, f.tail[1]], [f.tail[0] + 0.4, f.tail[1]]); angle(f.tail, [f.tail[0] - 3, f.tail[1]], f.nose, "\\alpha", {r: 2.4});
arrow(q, [q[0], q[1] + 2.8], {color: "green", label: "L"}); arrow(q, [q[0] + 1.5, q[1]], {color: "red", label: "D", side: "down"}); dot(q, {color: "white", label: "c/4", side: "down"});
for (const y of [-1.6, 0.2, 2]) arrow([-6.8, y], [-5, y], {color: "lightblue"}); note("V_\\infty", [-5.9, 2], "up", {color: "lightblue"});`),
  example("pressure-coefficient", "Pressure coefficient over the upper and lower surface of an airfoil", "aerodynamics pressure distribution Cp airfoil suction peak lift coefficient stagnation", String.raw`
const ax = axes({x: [0, 1, 0.2], y: [-1.5, 2.5, 0.5], xLabel: "$x/c$", yLabel: "$-C_p$"});
// Both start at the stagnation value and meet again at the trailing edge.
const up = x => -1 + 3 * (1 - exp(-x / 0.015)) - 2.2 * x ** 0.7, low = x => -1 + 1.05 * (1 - exp(-x / 0.08)) - 0.25 * x;
ax.plot(up, {color: "blue", samples: 500, label: "upper surface", side: "up"}); ax.plot(low, {color: "red", samples: 500, label: "lower surface", side: "down"}); ax.hline(0, {color: "muted"});
ax.area(up, 0, 1, {to: low, color: "yellow", fillOpacity: 0.12});`),
  example("lift-curve", "Lift coefficient against angle of attack up to stall", "aerodynamics lift curve slope stall zero-lift angle maximum lift coefficient cambered symmetric airfoil", String.raw`
const ax = axes({x: [-8, 20, 4], y: [-0.5, 2, 0.5], xLabel: "angle of attack $\\alpha$ (deg)", yLabel: "$C_l$"}), cl = (a, a0) => { const v = 0.105 * (a - a0), s = 13; return a < s - 3 ? v : 0.105 * (s - 3 - a0) + 0.105 * (a - s + 3) - 0.0165 * (a - s + 3) ** 2; };
ax.plot(a => cl(a, -4), {color: "blue", label: "cambered", side: "up"}); ax.plot(a => cl(a, 0), {color: "orange", label: "symmetric", side: "down"}); ax.hline(0, {color: "muted"}); ax.vline(0, {color: "muted"});
ax.dot(-4, 0, {label: "\\alpha_{L=0}", side: "down"});`),
  example("drag-polar", "Drag polar with the tangent for the best glide ratio", "aerodynamics aircraft performance drag polar induced drag parasite drag lift to drag ratio glide", String.raw`
const cd0 = 0.02, K = 0.045, cd = c => cd0 + K * c * c, best = sqrt(cd0 / K);
const ax = axes({x: [0, 0.12, 0.02], y: [0, 1.6, 0.4], xLabel: "$C_D$", yLabel: "$C_L$"}); ax.curve(c => [cd(c), c], {range: [0, 1.5], color: "blue"});
ax.line([0, 0], [cd(best) * 1.9, best * 1.9], {color: "yellow", dash: true}); ax.dot(cd(best), best, {label: "A", side: "up-left"}); ax.dot(cd0, 0, {color: "red", label: "C_{D,0}", side: "up-right"}); tell("best L/D", best / cd(best), "at CL", best);`),
  example("oblique-shock", "Oblique shock on a wedge in supersonic flow", "gas dynamics compressible flow aerodynamics supersonic wedge shock angle deflection theta-beta-M Mach number", String.raw`
const M = 2.5, g = 1.4, th = 15, f = b => { const s = sin(rad(b)); return deg(atan(2 / tan(rad(b)) * (M * M * s * s - 1) / (M * M * (g + cos(2 * rad(b))) + 2))) - th; };
const b = root(f, deg(asin(1 / M)) + 0.1, 60), T = [-2, -0.4], far = 6.5;
polygon([T, polar(T, far, th), [T[0] + far * cos(rad(th)), T[1] - far * sin(rad(th))]], {fill: "#444444", fillOpacity: 1, color: "muted"});
for (const s of [1, -1]) line(T, polar(T, far * 0.95, s * b), {color: "red", width: 5}); note("shock", polar(T, far * 0.6, b), "up-left", {color: "red"}); dashed(T, [5.5, T[1]]);
arrow([-6.6, 1.2], [-4.4, 1.2], {label: "M_1 = 2.5"}); const q = polar(T, 4, (b + th) / 2); arrow(q, polar(q, 1.3, th), {label: "M_2"});
words("1", [-3.4, 2.4], {size: 0.5}); words("2", polar(T, 3.1, (b + th) / 2), {size: 0.5}); angle(T, [4, T[1]], polar(T, 2, th), "\\theta", {r: 2.2}); angle(T, [4, T[1]], polar(T, 2, b), "\\beta", {r: 1.2}); tell("shock angle beta", b, "deg");`),
  example("expansion-fan", "Prandtl-Meyer expansion fan at a convex corner", "gas dynamics compressible flow supersonic expansion fan mach waves prandtl-meyer turning angle", String.raw`
const C = [-0.5, -0.6], th = 18, m1 = 38, m2 = 22; line([-6.5, C[1]], C, {width: 6}); line(C, polar(C, 6.6, -th), {width: 6}); dashed(C, [5.5, C[1]]);
for (const a of linspace(m1 + 5, m2 - th + 8, 6)) line(C, polar(C, 4.6, a), {color: "lightblue", width: 2.5});
angle(C, [4, C[1]], polar(C, 2, -th), "\\theta", {r: 2.6}); arrow([-6, 0.6], [-4, 0.6], {label: "M_1"}); const q = polar(C, 3, -8); arrow([2.6, -0.55], polar([2.6, -0.55], 2, -th), {label: "M_2"});
note("fan of Mach waves", polar(C, 4.7, 30), "up", {color: "lightblue"});`),
  example("nozzle-flow", "Converging-diverging nozzle with Mach number and pressure along it", "gas dynamics compressible flow nozzle choked throat isentropic area ratio back pressure normal shock rocket", String.raw`
const g = 1.4, A = x => 1 + 1.6 * (x < 0.4 ? ((0.4 - x) / 0.4) ** 2 : ((x - 0.4) / 0.6) ** 2 * 0.9), ar = M => (2 / (g + 1) * (1 + (g - 1) / 2 * M * M)) ** ((g + 1) / (2 * (g - 1))) / M;
const mach = x => abs(x - 0.4) < 1e-3 ? 1 : x < 0.4 ? root(M => ar(M) - A(x), 0.05, 1) : root(M => ar(M) - A(x), 1, 5), p = x => (1 + (g - 1) / 2 * mach(x) ** 2) ** (-g / (g - 1));
duct(t => 0.42 * A(t), {from: [-4.6, 2.4], to: [4.6, 2.4], fill: "blue", fillOpacity: 0.2}); arrow([-4.4, 2.4], [-3.2, 2.4]); dashed([-0.92, 3.4], [-0.92, -3], {color: "muted"}); note("throat", [-0.92, 3.3], "up", {color: "muted"});
const ax = axes({x: [0, 1], y: [0, 2.6, 0.5], box: [-4.6, -3, 9.2, 4], xLabel: "position along the nozzle", yLabel: "", xTicks: []}); ax.plot(mach, {color: "yellow", samples: 160}); ax.plot(p, {color: "red", samples: 160}); ax.legend([["Mach number", "yellow"], ["$p/p_0$", "red"]], "up-left");`),
  example("normal-shock", "Normal shock in a duct with the states before and after", "gas dynamics compressible flow normal shock stagnation pressure mach subsonic supersonic entropy", String.raw`
for (const y of [-1.5, 1.5]) line([-6, y], [6, y], {width: 6}); line([0, -1.5], [0, 1.5], {color: "red", width: 9}); note("shock", [0, 1.6], "up", {color: "red"});
rect([0, 0], 2.2, 2.6, {dash: true, color: "muted"}); for (const y of [-0.8, 0.8]) { arrow([-5.4, y], [-2.8, y], {color: "yellow"}); arrow([2.4, y], [3.6, y], {color: "blue"}); }
note("M_1 > 1", [-4, 0], "center", {color: "yellow"}); note("M_2", [4.6, 0], "center", {color: "blue"}); note("p_1, T_1, p_{01}", [-4, -2.2], "center"); note("p_2, T_2, p_{02}", [4, -2.2], "center");`),
  example("finite-wing", "Finite wing with trailing vortices and its spanwise lift", "aerodynamics finite wing downwash trailing vortices induced drag lifting line elliptic lift distribution aspect ratio", String.raw`
const b = 4.6; polygon([[-b, -0.4], [b, -0.4], [b, -1.4], [-b, -1.4]], {fill: "blue", fillOpacity: 0.2});
const l = x => 2.6 * sqrt(max(0, 1 - (x / b) ** 2)); path(linspace(-1, 1, 161).map(t => [b * sin(PI * t / 2), -0.4 + l(b * sin(PI * t / 2))]), {color: "green"}); for (const x of linspace(-4, 4, 9)) arrow([x, -0.4], [x, -0.4 + l(x)], {color: "green", width: 2.5});
note("\\Gamma(y)", [2.6, 1.8], "up-right", {color: "green"}); for (const s of [-1, 1]) { const c = [s * (b + 0.1), -2.1]; path(linspace(0, 1, 80).map(t => polar(c, 0.12 + 0.55 * t, 90 + s * 720 * t)), {color: "orange", arrow: 1}); }
for (const x of [-3, -1, 1, 3]) arrow([x, -1.6], [x, -2.6], {color: "red", width: 3}); note("w", [3, -2.6], "right", {color: "red"}); dim([-b, -3.3], [b, -3.3], "b");`),
  example("aircraft-climb", "Forces on an aircraft in a steady climb", "aerodynamics flight mechanics performance climb thrust lift drag weight flight path angle", String.raw`
const g = 18, c = [0, -0.2], P = (a, k) => polar(c, k, a); line(P(g, -5.6), P(g, 5.8), {color: "muted", dash: true, width: 2}); dashed(c, [5.6, c[1]]);
const body = (x, y) => { const u = polar([0, 0], 1, g), n = polar([0, 0], 1, g + 90); return [c[0] + x * u[0] + y * n[0], c[1] + x * u[1] + y * n[1]]; };
smooth([[1.9, 0], [1.4, 0.24], [-1.2, 0.2], [-1.9, 0.05], [-1.2, -0.16], [1.4, -0.18]].map(p => body(...p)), {closed: true, fill: "#444444", fillOpacity: 1}); polygon([[-1.85, 0.08], [-1.45, 0.12], [-1.75, 0.85], [-2.05, 0.85]].map(p => body(...p)), {fill: "#444444", fillOpacity: 1}); ellipse(body(0.15, -0.02), 0.75, 0.07, {rotate: g, fill: "white"});
arrow(c, P(g + 90, 2.9), {color: "green", label: "L"}); arrow(body(1.9, 0), P(g, 3.9), {color: "yellow", label: "T", side: "down-right"}); arrow(body(-1.9, 0), P(g, -3.2), {color: "red", label: "D"}); arrow(c, [c[0], c[1] - 2.8], {color: "blue", label: "W"}); angle(c, [5, c[1]], P(g, 5), "\\gamma", {r: 4.4});`),
];
