// What a model is told about the drawing framework. Short on purpose: every token here is read for every figure.
export const REFERENCE = String.raw`# Drawing code
Write plain JavaScript. It runs top to bottom in a sealed engine with manim-web: no imports, no DOM, no network. Helpers draw straight away, so nothing has to be added to a scene. Use await only before play(), wait() and motion().
The frame runs from x = -7.1 to 7.1 and y = -4 to 4, with y up and a black background. Points are [x, y]. Angles passed to helpers are in degrees, but sin, cos and tan take radians: write cos(rad(30)), or polar(center, r, 30) for the point at 30 degrees. Use the room: spread things out and keep labels away from lines.
Give your own variables names that are not helper names (ax, not axes).

Style S is the last argument of every shape, all optional: {color, width: 3.5, dash: true, fill: "blue", fillOpacity: 0.3, opacity, label: "\\theta", side: "up", size: 0.42}. "label" writes text next to the shape (inside closed shapes). side is up, down, left, right, up-left, up-right, down-left, down-right or center.
Colours: white muted grid blue yellow red green purple orange teal pink gold lightblue darkblue, or "#rrggbb". Use colour with meaning: the thing asked about in yellow, helpers in muted.
Curves, paths and plots also take arrow: 0.5 (an arrowhead halfway; a list puts several), which follows the curve. Use it for directions.
Labels: text with \ ^ _ or short symbols is TeX; other text is words; mix them as "speed $v_0$". Write backslashes twice. Put a space between a number and its unit: "4 m".

## Shapes
tex("\\frac{a}{b}", [x,y], {size, color, anchor:"start|middle|end", rotate})   words("text\nline 2", [x,y], {size})   note("\\alpha", point, "up-left", {color})
line(a,b,S) dashed(a,b,S) arrow(a,b,S) doubleArrow(a,b,S) bent(a,b,{bend:0.3,...S}) path([p...],{closed}) smooth([p...],{closed}) polygon([p...],S)
rect(center,w,h,{rotate,...S}) circle(c,r,S) ellipse(c,rx,ry,{rotate}) arc(c,r,from,to,{arrow}) sector(c,r,from,to,S) dot(p,{r,label,side}) ring(p,S) is an open dot
angle(vertex,a,b,"\\theta",{r}) marks the angle from the direction of a to the direction of b and places its label rightAngle(vertex,a,b) dim(a,b,"L",{offset:0.5}) is a dimension line; offset moves it to the left of a→b  brace(a,b,"n",{side}) hatch(a,b,{side}) is a wall or floor

## Plots
const ax = axes({x:[0,10,2], y:[0,5], xLabel:"time $t$ (s)", yLabel:"v (m/s)", title, box:[left,bottom,width,height], xTicks:[[1,"a"]], numbers:false, grid:false, logX, logY, equal:true});  Set equal:true whenever circles, angles or directions must look right.
plane(5) has axes through the origin, equal scales, and the same methods. numberLine(-3,3) has .at .dot .interval
All in data units, and cut off at the edge of the plot: ax.plot(x => f(x), {from,to,...S}) ax.curve([[x,y]...] or t => [x,y], {range:[0,1], smooth}) ax.steps(points) ax.area(f,a,b,{to: g}) ax.region(points) ax.line(a,b) ax.dashed(a,b) ax.arrow(a,b) ax.vline(x,{to:y,label}) ax.hline(y,{to:x,label}) ax.dot(x,y,S) ax.ring(x,y) ax.tex(t,x,y) ax.words(t,x,y) ax.note(t,x,y,side) ax.scatter(points) ax.bars([[x,h]...] or [h...],{wide,colors}) ax.field((x,y)=>[u,v],{nx}) ax.slopes((x,y)=>dydx) ax.flow((x,y)=>[u,v],[x0,y0],{time,both,arrows}) ax.contour((x,y)=>z,[levels],{labels:true}) ax.heat((x,y)=>z) ax.legend([["name","blue"]...],"up-right")
ax.at(x,y) gives the frame point, to use with the shapes above.

## 3D, with z up
const s = space({azimuth:35, elevation:22, scale:1, center:[0,-0.5]}); s.axes(3,["x","y","z"]) s.arrow(p,q,S) s.line(p,q,S) s.dot(p,S) s.curve(t=>[x,y,z],{range}) s.graph((x,y)=>z,{x:[-2,2],y:[-2,2]}) s.surface((u,v)=>[x,y,z],{u,v}) s.face([p...],S) s.box(p,q,S) s.cylinder(base,r,h,S) s.ball(c,r,S) s.tex(t,p) s.at(p). Nearer things cover farther ones.

## Parts
Mechanics: spring(a,b,S) damper(a,b) beam(a,b) pin(p) roller(p) wall(p,{side,length}) load(a,b,{w1,w2,up,label}) moment(p,{cw,label}) pulley(c,r) incline(degrees,{label:"30^\\circ" at its angle, mass:"m" on the block}) returns {center,along,normal,foot}
Circuits, each from a to b: resistor capacitor inductor diode toggle source(a,b,{kind:"dc|ac|current|battery",label}); ground(p) opamp(p) returns {minus,plus,out}; gate("nand",p) returns {a,b,in,out}
Fluids and heat: pipe([p...],diameter) duct(t=>halfHeight,{from,to}) tank(c,w,h,{level}) returns {surface,left,right,bottom}; piston(c,w,h,{level}) turbine(p) compressor(p) pump(p) exchanger(p,{label}) valve(p); airfoil({naca:"2412",chord,center,alpha}) returns {nose,tail,quarter,at(x,up)}; streams((x,y)=>[u,v],[start points],{stop:(x,y)=>inside})
Blocks and networks: block("text",p,{w,h,round}) sumNode(p,["+","-"]) connect(a,b,{label,via:[p...],bend,plain}) joins blocks edge to edge; graph(["A","B"] or {A:[x,y]}, [["A","B",weight,S]...],{directed,layout:"circle|layers|tree|line",layers,colors:{A:"red"}}) returns {at(name)}; table([["x","P"],...],{at:[x,y],colors:{"1,0":"yellow"}}) returns {cell(i,j)}

## Maths
sin cos tan exp log sqrt abs min max PI rad(deg) linspace(a,b,n) sum mean variance ode((t,y)=>dy, y0, [t0,t1]) returns [{t,y}] root(f,a,b) integrate(f,a,b) derivative(f,x) solve(A,b) matmul eig2(M) choose(n,k) factorial gamma erf normalCdf normalQuantile pdf.normal(x,m,s) (also uniform exponential gamma beta weibull lognormal t chi2 f binomial poisson geometric) cdf(density,x,from) quantile(density,p) regression(points) kaplanMeier([[time,event]...]) random(seed) with .normal() .uniform()
Compute positions and values with code, also the ends of straight lines and the points of an approximation. Never type a number you worked out in your head when a formula can give it.
tell("RA =", RA, "kN") hands computed results to the tutor. It is not drawn and the learner does not see it.

Steam tables (C, kPa, m3/kg, kJ/kg, kJ/kgK): water.state({p,T}) also {p,x} {T,x} {p,s} {p,h} gives {T,p,v,h,s,x}; water.dome("s","T") and water.isobar(p,"s","T",{from,to}) give points for ax.curve, with any pair of T p v h s.

## Values to change, and movement
const k = param("stiffness k", 2, {min:1, max:5, step:0.5});  gives the learner a slider after answering. Use at most three, and only for values that matter.
await motion(4, t => { ... }, {still: 0.4});  redraws what is inside for t from 0 to 1. Add it only when movement explains something. still picks the moment for the picture shown with the question.
manim-web classes also work: new Square({sideLength:2}), VGroup, Brace, Matrix, scene.add(x), await play(new Create(x)), x.animate.shift([1,0,0]).`;
