# What the examples cover

go figure! draws a new figure for each question. These examples show the model how such a figure is made, and it can start from one when the subject is close. A subject that is not listed can still be drawn. The [benchmark](benchmark.md) includes 16 subjects that have no example.

Every example is drawn by the same engine as a learner's figure, and the tests draw all of them. The [gallery](https://gadmaj.github.io/go-figure/) shows them with their code.

## Mathematics and statistics

| Course subject | Examples |
|---|---|
| Combinatorics | `venn-three` `lattice-paths` `necklaces` `recursion-tree` `bayes-tree` |
| Graph theory | `graph-coloring` `euler-hamilton` `bipartite-matching` `adjacency-matrix` `spanning-tree` `shortest-path` `max-flow` `hamming-code` |
| Operations research, linear programming | `linear-program` `simplex-tableau` `interior-point` |
| Operations research, networks and decisions | `transportation` `shortest-path` `spanning-tree` `max-flow` `project-network` `dynamic-programming` `branch-and-bound` `game-matrix` `markov-chain` `queue` |
| Nonlinear optimization | `convex-function` `gradient-descent` `kkt` `penalty-method` `lagrange-multiplier` `gradient-contours` |
| Numerical methods | `newton-method` `bisection` `interpolation` `quadrature` `runge-kutta` `convergence-order` `iterative-solver` `finite-difference-stencil` `finite-elements` |
| Differential equations and dynamical systems | `slope-field` `phase-portrait-linear` `trace-determinant` `limit-cycle` `nonlinear-pendulum` `bifurcation` `cobweb` `logistic-bifurcation` `lorenz-attractor` |
| Partial differential equations | `heat-equation` `wave-dalembert` `characteristics` `vibrating-modes` `plate-conduction` `finite-difference-stencil` |
| Mathematical modelling | `predator-prey` `sir-model` `dimensional-scaling` `lumped-cooling` `monte-carlo` |
| Vector and tensor analysis | `surface-gradient` `line-integral` `divergence-theorem` `stokes-surface` `stress-tensor-cube` `frenet-frame` `curved-surface-geodesic` `deformation` |
| Calculus and linear algebra | `derivative-tangent` `area-between` `solid-of-revolution` `taylor-polynomials` `polar-region` `double-integral` `saddle-surface` `linear-map` `eigenvectors` `projection-plane` `three-planes` |
| Real and complex analysis | `epsilon-delta` `uniform-convergence` `argand` `contour-integral` `conformal-map` |
| Abstract algebra and topology | `function-mapping` `subgroup-lattice` `commutative-diagram` `torus` |
| Probability and mathematical statistics | `normal-probability` `central-limit-theorem` `joint-density` `transformation-of-variable` `confidence-intervals` `power-curves` `likelihood` `sequential-test` `bayes-tree` |
| Random processes | `random-walk` `poisson-process` `birth-death` `markov-chain` `markov-classes` `queue` |
| Sampling | `sampling-designs` `monte-carlo` `confidence-intervals` |
| Nonparametric statistics | `permutation-test` `sign-rank-test` `box-plots` `qq-plot` |
| Survival analysis | `kaplan-meier` `censoring` `hazard-shapes` |
| Regression | `least-squares` `residual-plots` `regression-plane` `qq-plot` `logistic-regression` |
| Design of experiments | `interaction-plot` `latin-square` `factorial-cube` `anova-f` |
| Categorical data | `contingency-mosaic` `logistic-regression` |

## Engineering and science

| Subject | Examples |
|---|---|
| Statics and dynamics | `incline-free-body` `truss` `force-3d` `projectile` `slider-crank` `rolling-wheel` `atwood` `gear-train` |
| Mechanics of materials | `simply-supported-beam` `shear-moment-diagrams` `mohr-circle` `stress-element` `stress-strain` `torsion-shaft` `bending-stress` `beam-deflection` `column-buckling` `pressure-vessel` `section-properties` `fatigue-sn` |
| Vibrations and control | `damped-oscillation` `spring-mass-damper` `frequency-response` `feedback-loop` `step-response` `bode-plot` `bode-asymptotes` `root-locus` `nyquist` |
| Fluid mechanics | `hydrostatic-gate` `manometer` `venturi` `draining-tank` `jet-on-vane` `couette-flow` `pipe-velocity-profile` `moody-chart` `pump-system-curve` `boundary-layer` `hydraulic-jump` `vortex-flow` |
| Aerodynamics and gas dynamics | `cylinder-potential-flow` `airfoil-forces` `pressure-coefficient` `lift-curve` `drag-polar` `finite-wing` `aircraft-climb` `nozzle-flow` `normal-shock` `oblique-shock` `expansion-fan` |
| Thermodynamics | `carnot-pv` `rankine-ts` `power-plant` `otto-pv` `diesel-pv` `brayton-ts` `refrigeration-ph` `water-tv` `heat-engine` `piston-process` |
| Heat transfer | `composite-wall` `fin` `heat-exchanger` `lumped-cooling` `plate-conduction` `blackbody-spectrum` |
| Turbomachinery and propulsion | `velocity-triangles` `jet-engine` `brayton-ts` |
| Circuits, electronics and fields | `resistor-network` `rc-circuit` `rlc-circuit` `phasors` `three-phase` `inverting-amplifier` `rectifier` `diode-curve` `mosfet-curves` `electric-field` `solenoid` |
| Digital logic and signals | `logic-circuit` `karnaugh-map` `state-machine` `sampling` `fourier-spectrum` `convolution` `z-plane` |
| Materials, chemical and civil | `eutectic` `crystal-cells` `miller-plane` `mccabe-thiele` `reactors` `retaining-wall` |
| Optics and modern physics | `thin-lens` `double-slit` `quantum-well` |

Beside these examples, the 87 templates of version 0.1 can still be used as a starting point, and so can figures already drawn for the same part of the course.

Steam properties come from tables made with CoolProp (IAPWS-95). The tests compare a few of them with printed values. Curves such as the Moody chart and the compressible-flow relations are computed from their formulas.
