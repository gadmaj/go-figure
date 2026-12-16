import { example } from "./types.ts";
/** Statics, dynamics, vibrations and mechanics of materials. */
export const mechanics = [
  example("incline-free-body", "Free body diagram of a block on a rough incline", "statics dynamics friction normal force weight components newton's second law inclined plane slope", String.raw`
const th = 30, s = incline(th, {label: "30^\\circ", along: 0.55}), c = s.center;
const along = k => [c[0] + k * s.along[0], c[1] + k * s.along[1]], out = k => [c[0] + k * s.normal[0], c[1] + k * s.normal[1]];
arrow(c, [c[0], c[1] - 2], {color: "yellow", label: "mg"});
arrow(c, out(1.9), {color: "lightblue", label: "N"});
arrow(c, along(1.8), {color: "red", label: "f"});
dashed(c, out(-1.6)); angle(c, [c[0], c[1] - 1], out(-1), "30^\\circ", {r: 0.9});`),
  example("truss", "Planar truss with a pin, a roller and a joint load", "statics truss method of joints sections member force tension compression zero-force member", String.raw`
const J = {A: [-5, -1.5], B: [-1.7, -1.5], C: [1.7, -1.5], D: [5, -1.5], E: [-1.7, 1.6], F: [1.7, 1.6]};
for (const m of ["AB", "BC", "CD", "AE", "EF", "FD", "BE", "CF", "EC"]) line(J[m[0]], J[m[1]], {width: 5});
pin(J.A); roller(J.D);
for (const [n, p] of Object.entries(J)) dot(p, {color: "white", label: n, side: p[1] > 0 ? "up" : "up-left"});
arrow([-1.7, -1.6], [-1.7, -3], {color: "yellow", label: "20 kN", side: "right"}); arrow([1.7, -1.6], [1.7, -3], {color: "yellow", label: "20 kN", side: "right"});
dim([-5, -3.5], [-1.7, -3.5], "3 m"); dim([-1.7, -3.5], [1.7, -3.5], "3 m"); dim([1.7, -3.5], [5, -3.5], "3 m"); dim([6, -1.5], [6, 1.6], "3 m", {side: "right"});`),
  example("shear-moment-diagrams", "Beam with its shear force and bending moment diagrams", "mechanics of materials statics shear force bending moment diagram distributed load reactions beam", String.raw`
// L = 6 m, w = 4 kN/m over the left half, P = 6 kN at 4.5 m
const L = 6, w = 4, P = 6, RB = (w * 3 * 1.5 + P * 4.5) / L, RA = w * 3 + P - RB;
const V = x => RA - w * min(x, 3) - (x > 4.5 ? P : 0), Mo = x => integrate(V, 0, x), X = x => -4.5 + 9 * x / L;
beam([X(0), 3], [X(L), 3]); pin([X(0), 2.88]); roller([X(L), 2.88]);
load([X(0), 3.12], [X(3), 3.12], {w1: 0.55, label: "4 kN/m"}); arrow([X(4.5), 3.9], [X(4.5), 3.12], {label: "6 kN", side: "right"});
const v = axes({x: [0, L, 1], y: [-12, 12, 6], yLabel: "V (kN)", xLabel: "", box: [-4.5, 0, 9, 1.9]}), m = axes({x: [0, L, 1], y: [0, 18, 6], yLabel: "M (kN m)", xLabel: "x (m)", box: [-4.5, -3.2, 9, 2.4]});
v.hline(0, {dash: false, color: "muted"}); v.curve([[0, 0], ...linspace(0, 4.4999, 60).map(x => [x, V(x)]), [4.5001, V(4.6)], [L, V(L)], [L, 0]], {color: "blue"});
m.plot(Mo, {color: "yellow"}); m.area(Mo, 0, L, {color: "yellow", fillOpacity: 0.15});
tell("RA =", RA, "kN, RB =", RB, "kN, M at 4.5 m =", Mo(4.5), "kN m");`),
  example("mohr-circle", "Mohr's circle for plane stress", "mechanics of materials stress transformation principal stress maximum shear sigma tau", String.raw`
const sx = 80, sy = -20, t = 40, c = (sx + sy) / 2, R = hypot((sx - sy) / 2, t);
const ax = axes({x: [-60, 120, 20], y: [-80, 80, 20], cross: true, equal: true, numbers: false, grid: false, xLabel: "\\sigma", yLabel: "\\tau"});
ax.circle([c, 0], R, {color: "blue"}); ax.dashed([sx, -t], [sy, t]);
ax.dot(c, 0, {color: "white", label: "C", side: "down"});
ax.dot(sx, -t, {label: "X(80, -40)", side: "right"}); ax.dot(sy, t, {label: "Y(-20, 40)", side: "left"});
ax.dot(c + R, 0, {color: "red", label: "\\sigma_1", side: "up-right"}); ax.dot(c - R, 0, {color: "red", label: "\\sigma_2", side: "up-left"});
tell("centre", c, "radius", R, "principal stresses", c + R, c - R);`),
  example("stress-element", "Plane stress element and the element turned by an angle", "mechanics of materials stress components normal stress shear stress rotated element transformation", String.raw`
const face = (c, deg, names) => {
  rect(c, 2, 2, {rotate: deg, fill: "blue", fillOpacity: 0.2});
  for (const k of [0, 1, 2, 3]) {
    const a = deg + 90 * k, p = polar(c, 1.08, a), side = polar(p, 0.75, a + 90), s = k % 2 ? -1 : 1;
    arrow(p, polar(p, 1, a), {color: "yellow", label: k < 2 ? names[k] : undefined});
    const q = polar(c, 1.25, a), d = k % 2 ? 90 * s : 90; arrow(polar(q, -0.7, a + d), polar(q, 0.7, a + d), {color: "red", width: 3.5});
  }
};
face([-3.6, 0], 0, ["\\sigma_x", "\\sigma_y"]); note("\\tau_{xy}", [-2.1, 0.9], "up-right", {color: "red"});
face([3.4, 0], 30, ["\\sigma_{x'}", "\\sigma_{y'}"]);
dashed([3.4, 0], [6.6, 0]); angle([3.4, 0], [6, 0], polar([3.4, 0], 2, 30), "\\theta", {r: 2.4});`),
  example("stress-strain", "Engineering stress-strain curve of a ductile metal", "materials tensile test yield strength ultimate tensile strength fracture elastic modulus ductility offset", String.raw`
const ax = axes({x: [0, 0.25], y: [0, 500], xLabel: "strain $\\epsilon$", yLabel: "stress $\\sigma$ (MPa)", numbers: false, grid: false});
const pts = [[0, 0], [0.012, 270], [0.02, 310], [0.05, 385], [0.09, 430], [0.14, 445], [0.18, 430], [0.21, 390]];
ax.curve([[0, 0], [0.012, 270]], {color: "blue"}); ax.curve(pts.slice(1), {smooth: true, color: "blue"});
ax.dashed([0.008, 0], [0.0225, 326]);
ax.dot(0.0215, 316, {label: "A", side: "up-left"}); ax.dot(0.14, 445, {label: "B", side: "up"}); ax.dot(0.21, 390, {label: "C", side: "right"});
ax.note("slope $E$", 0.006, 130, "right", {color: "muted"});`),
  example("torsion-shaft", "Circular shaft in torsion with its shear stress distribution", "mechanics of materials torsion torque angle of twist shear stress polar moment of inertia shaft", String.raw`
polygon([[-6, 0.8], [-0.2, 0.8], [-0.2, -0.8], [-6, -0.8]], {width: 0, fill: "blue", fillOpacity: 0.2});
line([-6, 0.8], [-0.2, 0.8]); line([-6, -0.8], [-0.2, -0.8]); wall([-6, 0], {length: 2.4}); ellipse([-0.2, 0], 0.35, 0.8, {fill: "blue", fillOpacity: 0.35});
moment([0.5, 0], {r: 0.8, label: "T", side: "up"}); dim([-6, -1.6], [-0.2, -1.6], "L");
const c = [4.3, 0], r = 1.9; circle(c, r, {fill: "blue", fillOpacity: 0.15}); dot(c, {color: "white"});
for (const k of [0.25, 0.5, 0.75, 1]) arrow([c[0] + k * r, c[1]], [c[0] + k * r, c[1] + 1.5 * k], {color: "red", width: 3.5});
line(c, [c[0] + r, c[1] + 1.5], {color: "red", width: 2}); line(c, [c[0] + r, c[1]], {color: "muted"});
note("\\tau(r)", [c[0] + r, 1.5], "right", {color: "red"}); dim([c[0], -2.3], [c[0] + r, -2.3], "R");`),
  example("bending-stress", "Bending stress over the height of a beam section", "mechanics of materials flexure neutral axis moment of inertia T-section normal stress linear distribution", String.raw`
// T-section: flange 160 x 20 mm on a web 20 x 140 mm; y from the bottom
const A1 = 160 * 20, A2 = 20 * 140, yb = (A1 * 150 + A2 * 70) / (A1 + A2), k = 4.8 / 160, Y = y => -2.4 + k * y, x0 = -4;
polygon([[-80, 160], [80, 160], [80, 140], [10, 140], [10, 0], [-10, 0], [-10, 140], [-80, 140]].map(p => [x0 + k * p[0], Y(p[1])]), {fill: "blue", fillOpacity: 0.25});
dashed([-6.8, Y(yb)], [5.8, Y(yb)], {color: "yellow", label: "N.A."});
const s = y => 0.02 * (yb - y), b = 2.6; line([b, Y(0)], [b, Y(160)], {color: "muted"});
path([[b, Y(yb)], [b + s(160), Y(160)], [b, Y(160)]], {closed: true, fill: "red", label: "compression", side: "left"}); path([[b, Y(yb)], [b + s(0), Y(0)], [b, Y(0)]], {closed: true, fill: "blue", color: "blue", label: "tension", side: "right"});
dim([-1.2, Y(0)], [-1.2, Y(yb)], "\\bar y", {side: "right"});
tell("centroid from the bottom", yb, "mm");`),
  example("column-buckling", "Buckled shapes of a column for different end supports", "mechanics of materials euler buckling effective length critical load column pinned fixed free", String.raw`
const H = 5, f = [["pinned, pinned", t => sin(PI * t)], ["fixed, free", t => 1 - cos(PI * t / 2)], ["fixed, fixed", t => (1 - cos(2 * PI * t)) / 2]];
f.forEach(([name, d], i) => {
  const x = -4.6 + 4.6 * i, p = t => [x + 0.75 * d(t), -2.6 + H * t];
  dashed([x, -2.6], [x, 2.4], {width: 2}); smooth(linspace(0, 1, 24).map(p), {color: "blue", width: 6});
  arrow([p(1)[0], 3.5], [p(1)[0], 2.55], {color: "yellow", label: "P", side: "right"}); words(name, [x, -3.5]);
  if (i === 0) { pin([x, -2.6]); dot([x, 2.4], {color: "white"}); } else hatch([x - 0.6, -2.6], [x + 0.6, -2.6], {side: "down"});
  if (i === 2) { rect([x, 2.4], 0.7, 0.2, {fill: "#333333", fillOpacity: 1}); line([x - 0.5, 2.1], [x - 0.5, 2.7], {color: "muted"}); line([x + 0.5, 2.1], [x + 0.5, 2.7], {color: "muted"}); }
});`),
  example("projectile", "Projectile path with its velocity components", "dynamics kinematics projectile motion launch angle range trajectory gravity", String.raw`
const v0 = 20, th = param("launch angle (deg)", 50, {min: 20, max: 75, step: 5}), g = 9.81, vx = v0 * cos(rad(th)), vy = v0 * sin(rad(th)), T = 2 * vy / g;
const ax = axes({x: [0, 45, 5], y: [0, 22, 5], xLabel: "x (m)", yLabel: "y (m)", equal: true}), p = t => [vx * t, vy * t - g * t * t / 2];
ax.curve(p, {range: [0, T], color: "blue", arrow: 0.75});
for (const t of [0, T / 2]) { const [x, y] = p(t), u = vy - g * t, k = 0.32; ax.arrow([x, y], [x + k * vx, y], {color: "green", label: t ? "" : "v_x", side: "down"}); if (abs(u) > 0.1) ax.arrow([x, y], [x, y + k * u], {color: "red", label: "v_y", side: "left"}); ax.dot(x, y, {color: "white"}); }
ax.arrow([0, 0], [0.32 * vx, 0.32 * vy], {label: "v_0"}); angle(ax.at(0, 0), ax.at(5, 0), ax.at(vx, vy), "\\theta", {r: 0.8});
tell("range", vx * T, "m, height", vy * vy / (2 * g), "m, time", T, "s");`),
  example("slider-crank", "Slider-crank mechanism with its angles and lengths", "dynamics machine kinematics linkage piston connecting rod crank angle velocity engine mechanism", String.raw`
const r = 1.5, L = 4.6, O = [-4.2, 0], at = a => { const A = polar(O, r, a); return [A, [A[0] + sqrt(L * L - A[1] * A[1]), 0]]; };
await motion(3, t => {
  const a = 50 + 360 * t, [A, B] = at(a);
  circle(O, r, {color: "muted", dash: true, width: 2}); line([O[0], 0], [4, 0], {color: "muted", width: 2, dash: true});
  hatch([-1.45, -0.82], [3.2, -0.82], {side: "down"}); hatch([-1.45, 0.82], [3.2, 0.82], {side: "up"});
  line(O, A, {width: 7, color: "yellow", label: "r"}); line(A, B, {width: 6, color: "blue", label: "l", side: "down"});
  rect([B[0] + 0.3, 0], 1.5, 1.5, {fill: "#333333", fillOpacity: 1, z: -1}); for (const p of [O, A, B]) dot(p, {color: "white"});
  angle(O, [0, 0], A, "\\theta", {r: 0.6});
});
moment(O, {r: 2, color: "green", label: "\\omega", side: "up"});`),
  example("rolling-wheel", "Wheel that rolls without slipping, with velocities at its points", "dynamics rigid body kinematics rolling instantaneous centre velocity angular velocity wheel", String.raw`
const c = [-1, 0.2], R = 2.1, v = 1.2; hatch([-6, c[1] - R], [6, c[1] - R], {side: "down"});
circle(c, R, {color: "white"}); dot(c, {color: "white", label: "C", side: "down-right"}); dot([c[0], c[1] - R], {color: "red", label: "P", side: "up-right"});
for (const [y, k, n] of [[0, 1, "v_C"], [R, 2, "v_A"]]) arrow([c[0], c[1] + y], [c[0] + k * v, c[1] + y], {label: n, side: "right"});
const B = [c[0] + R, c[1]]; arrow(B, [B[0] + v, B[1] - v], {label: "v_B", side: "right"});
dashed([c[0], c[1] - R], [c[0], c[1] + R]); line(c, polar(c, R, 215), {color: "muted", label: "R"});
arc(c, 0.8, 160, 60, {arrow: true, color: "green", label: "\\omega"});`),
  example("atwood", "Two masses on a rope over a pulley", "dynamics newton's laws tension acceleration pulley atwood machine rope connected masses", String.raw`
const c = [0, 2.2], r = 0.8; hatch([-1.4, 3.5], [1.4, 3.5], {side: "up"}); line(c, [0, 3.5], {width: 5}); pulley(c, r);
const mass = (x, y, s, name, col) => { line([x, c[1]], [x, y + s / 2], {width: 3}); rect([x, y], s, s, {fill: col, fillOpacity: 0.35, color: col, label: name}); arrow([x, y - s / 2], [x, y - s / 2 - 1.1], {label: name + " g", side: "right"}); arrow([x, y + s / 2], [x, y + s / 2 + 1], {color: "green", label: "T", side: x < 0 ? "left" : "right"}); };
mass(-r, -1, 0.9, "m_1", "blue"); mass(r, -0.1, 1.2, "m_2", "red");
arrow([2.8, 0.4], [2.8, -0.8], {color: "muted", label: "a"}); arrow([-2.8, -0.8], [-2.8, 0.4], {color: "muted", label: "a"});`),
  example("spring-mass-damper", "Mass on a spring and a damper with a driving force", "vibrations spring mass damper forced response free body equation of motion stiffness damping", String.raw`
wall([-5.4, 0], {length: 3}); hatch([-5.4, -1.1], [4, -1.1], {side: "down"});
spring([-5.4, 0.55], [-1, 0.55], {label: "k", side: "up"}); damper([-5.4, -0.45], [-1, -0.45], {label: "c", side: "down"});
rect([0.2, 0], 2.4, 2, {fill: "blue", fillOpacity: 0.3, color: "blue", label: "m", side: "center"}); for (const x of [-0.5, 0.9]) circle([x, -1.05], 0.08, {color: "muted"});
arrow([1.4, 0], [3.4, 0], {label: "F_0\\cos\\omega t"});
dashed([0.2, 1.1], [0.2, 2.1]); arrow([0.2, 1.8], [1.7, 1.8], {color: "green", label: "x(t)"});`),
  example("frequency-response", "Magnification factor of a damped oscillator", "vibrations resonance frequency ratio damping ratio amplitude forced vibration transmissibility", String.raw`
const ax = axes({x: [0, 2.5, 0.5], y: [0, 5, 1], xLabel: "frequency ratio $\\omega/\\omega_n$", yLabel: "$X k / F_0$"});
const list = [[0.1, "red"], [0.2, "yellow"], [0.5, "green"], [1, "blue"]];
for (const [z, color] of list) ax.plot(r => 1 / hypot(1 - r * r, 2 * z * r), {color});
ax.legend(list.map(([z, c]) => ["$\\zeta$ = " + z, c]));`),
  example("beam-deflection", "Deflected cantilever with an end load", "mechanics of materials cantilever deflection slope elastic curve tip displacement stiffness", String.raw`
const L = 8, d = x => -1.5 * (3 * L * x * x - x ** 3) / (2 * L ** 3), X = x => [-4 + x, 1 + d(x)];
wall([-4, 1], {length: 2.4}); dashed([-4, 1], [4, 1]); smooth(linspace(0, L, 30).map(X), {color: "blue", width: 9});
arrow([4, 2.2], [4, 1.1], {label: "P", side: "right"}); dim([4.7, 1], [4.7, 1 + d(L)], "\\delta", {side: "right"});
// The tangent at the tip meets the undeformed axis at L/3 from the wall.
const O = [-4 + L / 3, 1], tip = [4.8, 1 + d(L) * (4.8 + 4 - L / 3) / (2 * L / 3)]; line(O, tip, {color: "red", width: 2.5}); angle(O, [4, 1], tip, "\\theta", {r: 2.2, color: "red"});
dim([-4, -1.6], [4, -1.6], "L"); note("EI", [-1, 0.75], "down-left", {color: "muted"});`),
];
