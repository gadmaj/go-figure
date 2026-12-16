// Reference notes a tutor can allow in a question. Plain Markdown with TeX.
export interface Note { id: string; title: string; subject: "Mathematics" | "Physics" | "Materials and chemistry" | "Computing and statistics"; text: string; widget?: "periodic-table"; figures?: { templateId: string; values: unknown }[] }
const r = String.raw;
export const NOTES: readonly Note[] = [
  { id: "periodic-table", title: "Periodic table", subject: "Materials and chemistry", widget: "periodic-table", text: "Each cell shows the atomic number, the symbol and the atomic weight in g/mol. A number in brackets is the mass number of the longest-lived isotope." },
  { id: "constants", title: "Physical constants", subject: "Physics", text: r`
| Constant | Symbol | Value |
|---|---|---|
| Speed of light | $c$ | $2.998\times10^{8}$ m/s |
| Planck constant | $h$ | $6.626\times10^{-34}$ J·s $=4.136\times10^{-15}$ eV·s |
| Elementary charge | $e$ | $1.602\times10^{-19}$ C |
| Avogadro constant | $N_A$ | $6.022\times10^{23}$ mol$^{-1}$ |
| Boltzmann constant | $k_B$ | $1.381\times10^{-23}$ J/K $=8.617\times10^{-5}$ eV/K |
| Gas constant | $R$ | $8.314$ J/(mol·K) |
| Gravitational constant | $G$ | $6.674\times10^{-11}$ N·m²/kg² |
| Standard gravity | $g$ | $9.81$ m/s² |
| Electric constant | $\varepsilon_0$ | $8.854\times10^{-12}$ F/m |
| Coulomb constant | $k_e=1/(4\pi\varepsilon_0)$ | $8.988\times10^{9}$ N·m²/C² |
| Magnetic constant | $\mu_0$ | $1.257\times10^{-6}$ N/A² |
| Electron mass | $m_e$ | $9.109\times10^{-31}$ kg |
| Proton mass | $m_p$ | $1.673\times10^{-27}$ kg |
| Atomic mass unit | u | $1.661\times10^{-27}$ kg |
| Stefan–Boltzmann constant | $\sigma$ | $5.670\times10^{-8}$ W/(m²·K⁴) |
` },
  { id: "units", title: "SI prefixes and unit conversions", subject: "Physics", text: r`
| Prefix | Factor | Prefix | Factor |
|---|---|---|---|
| tera, T | $10^{12}$ | centi, c | $10^{-2}$ |
| giga, G | $10^{9}$ | milli, m | $10^{-3}$ |
| mega, M | $10^{6}$ | micro, µ | $10^{-6}$ |
| kilo, k | $10^{3}$ | nano, n | $10^{-9}$ |
| | | pico, p | $10^{-12}$ |

- $1$ N $=1$ kg·m/s², $\;1$ J $=1$ N·m, $\;1$ W $=1$ J/s, $\;1$ Pa $=1$ N/m²
- $1$ MPa $=1$ N/mm², $\;1$ GPa $=10^3$ MPa
- $1$ eV $=1.602\times10^{-19}$ J
- $1$ Å $=0.1$ nm $=10^{-10}$ m
- $T(\text{K})=T(^\circ\text{C})+273.15$
- $1$ in $=25.4$ mm, $\;1$ lbf $=4.448$ N, $\;1$ ksi $=6.895$ MPa, $\;1$ atm $=101.325$ kPa
` },
  { id: "right-hand-rule", title: "Right-hand rule", subject: "Physics", figures: [{ templateId: "right-hand-rule", values: { rule: "cross product", showNames: true, showResult: true } }, { templateId: "right-hand-rule", values: { rule: "curl", showNames: true, showResult: true } }], text: r`
Use your **right** hand.

- **Cross product** $\vec a\times\vec b$: point the index finger along $\vec a$ and the middle finger along $\vec b$. The thumb points along $\vec a\times\vec b$.
- **Force on a moving charge** $\vec F=q\,\vec v\times\vec B$: index finger along $\vec v$, middle finger along $\vec B$, thumb along $\vec F$. For a negative charge the force points the other way.
- **Field around a current:** point the thumb along the current. The curled fingers show the direction of $\vec B$.
- **Rotation and torque:** curl the fingers the way it turns. The thumb points along $\vec\omega$ or $\vec\tau=\vec r\times\vec F$.

Order matters: $\vec a\times\vec b=-\,\vec b\times\vec a$.
` },
  { id: "complex-numbers", title: "Imaginary and complex numbers", subject: "Mathematics", figures: [{ templateId: "complex-plane", values: { real: 3, imaginary: 2, showName: true, showModulus: true, showAngle: true, showValues: false, showConjugate: true } }], text: r`
The **imaginary unit** $i$ is defined by $i^2=-1$.

- Powers repeat every four: $i^1=i,\; i^2=-1,\; i^3=-i,\; i^4=1$
- A **complex number** is $z=a+bi$ with real part $a$ and imaginary part $b$, both real numbers
- For $a>0$: $\sqrt{-a}=i\sqrt a$
- Conjugate: $\bar z=a-bi$, and $z\bar z=a^2+b^2$
- Modulus: $|z|=\sqrt{a^2+b^2}$
- Polar form: $z=re^{i\theta}=r(\cos\theta+i\sin\theta)$ with $r=|z|$
- Euler's formula: $e^{i\theta}=\cos\theta+i\sin\theta$, so $e^{i\pi}=-1$
- Division: $\dfrac{z}{w}=\dfrac{z\bar w}{|w|^2}$
` },
  { id: "algebra", title: "Algebra, powers and logarithms", subject: "Mathematics", text: r`
- $ax^2+bx+c=0$ has $x=\dfrac{-b\pm\sqrt{b^2-4ac}}{2a}$. The discriminant $b^2-4ac$ is positive for two real roots, zero for one, negative for a complex pair.
- $a^m a^n=a^{m+n},\quad (a^m)^n=a^{mn},\quad a^{-n}=1/a^n,\quad a^{1/n}=\sqrt[n]{a}$
- $\log(xy)=\log x+\log y,\quad \log(x/y)=\log x-\log y,\quad \log(x^n)=n\log x$
- $\log_b x=\dfrac{\ln x}{\ln b},\quad e^{\ln x}=x$
- $(a+b)^2=a^2+2ab+b^2,\quad a^2-b^2=(a-b)(a+b)$
` },
  { id: "trigonometry", title: "Trigonometry", subject: "Mathematics", text: r`
| $\theta$ | $0$ | $30^\circ=\frac{\pi}{6}$ | $45^\circ=\frac{\pi}{4}$ | $60^\circ=\frac{\pi}{3}$ | $90^\circ=\frac{\pi}{2}$ |
|---|---|---|---|---|---|
| $\sin\theta$ | $0$ | $\frac12$ | $\frac{\sqrt2}{2}$ | $\frac{\sqrt3}{2}$ | $1$ |
| $\cos\theta$ | $1$ | $\frac{\sqrt3}{2}$ | $\frac{\sqrt2}{2}$ | $\frac12$ | $0$ |
| $\tan\theta$ | $0$ | $\frac{\sqrt3}{3}$ | $1$ | $\sqrt3$ | undefined |

- In a right triangle: $\sin=\dfrac{\text{opposite}}{\text{hypotenuse}},\;\cos=\dfrac{\text{adjacent}}{\text{hypotenuse}},\;\tan=\dfrac{\text{opposite}}{\text{adjacent}}$
- $\sin^2\theta+\cos^2\theta=1$
- $\sin(a\pm b)=\sin a\cos b\pm\cos a\sin b$
- $\cos(a\pm b)=\cos a\cos b\mp\sin a\sin b$
- $\sin2\theta=2\sin\theta\cos\theta,\quad \cos2\theta=\cos^2\theta-\sin^2\theta$
- Law of cosines: $c^2=a^2+b^2-2ab\cos C$. Law of sines: $\dfrac{a}{\sin A}=\dfrac{b}{\sin B}=\dfrac{c}{\sin C}$
` },
  { id: "derivatives", title: "Derivatives", subject: "Mathematics", text: r`
$f'(x)=\displaystyle\lim_{h\to0}\frac{f(x+h)-f(x)}{h}$

| $f$ | $f'$ | $f$ | $f'$ |
|---|---|---|---|
| $x^n$ | $nx^{n-1}$ | $\sin x$ | $\cos x$ |
| $e^x$ | $e^x$ | $\cos x$ | $-\sin x$ |
| $a^x$ | $a^x\ln a$ | $\tan x$ | $\sec^2x$ |
| $\ln x$ | $1/x$ | $\arctan x$ | $\dfrac{1}{1+x^2}$ |

- Product: $(fg)'=f'g+fg'$
- Quotient: $\left(\dfrac fg\right)'=\dfrac{f'g-fg'}{g^2}$
- Chain: $\big(f(g(x))\big)'=f'(g(x))\,g'(x)$
` },
  { id: "integrals", title: "Integrals", subject: "Mathematics", text: r`
| $f$ | $\int f\,dx$ (add $C$) | $f$ | $\int f\,dx$ (add $C$) |
|---|---|---|---|
| $x^n,\;n\ne-1$ | $\dfrac{x^{n+1}}{n+1}$ | $\sin x$ | $-\cos x$ |
| $1/x$ | $\ln\lvert x\rvert$ | $\cos x$ | $\sin x$ |
| $e^x$ | $e^x$ | $\dfrac{1}{1+x^2}$ | $\arctan x$ |

- Fundamental theorem: $\displaystyle\int_a^b f(x)\,dx=F(b)-F(a)$ where $F'=f$
- By parts: $\displaystyle\int u\,dv=uv-\int v\,du$
- Substitution: $\displaystyle\int f(g(x))\,g'(x)\,dx=\int f(u)\,du$
` },
  { id: "series", title: "Taylor series", subject: "Mathematics", text: r`
$f(x)=\displaystyle\sum_{n=0}^{\infty}\frac{f^{(n)}(a)}{n!}(x-a)^n$ where the series converges to $f$

- $e^x=1+x+\dfrac{x^2}{2!}+\dfrac{x^3}{3!}+\cdots$
- $\sin x=x-\dfrac{x^3}{3!}+\dfrac{x^5}{5!}-\cdots$
- $\cos x=1-\dfrac{x^2}{2!}+\dfrac{x^4}{4!}-\cdots$
- $\dfrac{1}{1-x}=1+x+x^2+\cdots$ for $|x|<1$
- $\ln(1+x)=x-\dfrac{x^2}{2}+\dfrac{x^3}{3}-\cdots$ for $-1<x\le1$
` },
  { id: "vectors", title: "Vectors", subject: "Mathematics", text: r`
- Length: $|\vec a|=\sqrt{a_x^2+a_y^2+a_z^2}$
- Dot product: $\vec a\cdot\vec b=a_xb_x+a_yb_y+a_zb_z=|\vec a||\vec b|\cos\theta$. It is zero for perpendicular vectors.
- Cross product: $\vec a\times\vec b=(a_yb_z-a_zb_y,\;a_zb_x-a_xb_z,\;a_xb_y-a_yb_x)$, with length $|\vec a||\vec b|\sin\theta$
- Projection of $\vec a$ on $\vec b$: $\dfrac{\vec a\cdot\vec b}{|\vec b|^2}\,\vec b$
` },
  { id: "matrices", title: "Matrices", subject: "Mathematics", text: r`
- $(AB)_{ij}=\sum_k A_{ik}B_{kj}$. In general $AB\ne BA$.
- $\det\begin{bmatrix}a&b\\c&d\end{bmatrix}=ad-bc$
- $\begin{bmatrix}a&b\\c&d\end{bmatrix}^{-1}=\dfrac{1}{ad-bc}\begin{bmatrix}d&-b\\-c&a\end{bmatrix}$ when $ad-bc\ne0$
- $(AB)^T=B^TA^T,\quad (AB)^{-1}=B^{-1}A^{-1}$
- Eigenvalues: $A\vec v=\lambda\vec v$ with $\vec v\ne0$, found from $\det(A-\lambda I)=0$
- The trace is the sum of the eigenvalues, and the determinant is their product.
` },
  { id: "geometry", title: "Areas and volumes", subject: "Mathematics", text: r`
| Shape | Area | Solid | Volume | Surface |
|---|---|---|---|---|
| Triangle | $\frac12bh$ | Sphere | $\frac43\pi r^3$ | $4\pi r^2$ |
| Circle | $\pi r^2$ | Cylinder | $\pi r^2h$ | $2\pi r^2+2\pi rh$ |
| Trapezoid | $\frac12(a+b)h$ | Cone | $\frac13\pi r^2h$ | $\pi r^2+\pi r\sqrt{r^2+h^2}$ |

Circumference of a circle: $2\pi r$. Cube diagonals: face $a\sqrt2$, body $a\sqrt3$.
` },
  { id: "mechanics", title: "Mechanics", subject: "Physics", text: r`
**Constant acceleration:** $v=v_0+at,\quad x=x_0+v_0t+\frac12at^2,\quad v^2=v_0^2+2a(x-x_0)$

- Newton's laws: no net force means constant velocity; $\sum\vec F=m\vec a$; forces come in equal and opposite pairs on two different bodies
- Weight $mg$. Friction: $f_s\le\mu_sN,\;f_k=\mu_kN$
- Circular motion: $a_c=v^2/r=\omega^2r$
- Work $W=\vec F\cdot\vec d$ for a constant force. Kinetic energy $\frac12mv^2$. Gravity $mgh$. Spring $F=-kx,\;\frac12kx^2$
- Momentum $\vec p=m\vec v$, conserved when there is no net external force
- Torque $\tau=rF\sin\theta=I\alpha$
` },
  { id: "electricity", title: "Electricity and magnetism", subject: "Physics", text: r`
- Coulomb's law: $F=k_e\dfrac{|q_1q_2|}{r^2}$. Field of a point charge: $E=k_e\dfrac{|q|}{r^2}$, pointing away from positive charge
- Ohm's law: $V=IR$. Power: $P=IV=I^2R=V^2/R$
- Series: $R=R_1+R_2+\cdots$. Parallel: $\dfrac1R=\dfrac1{R_1}+\dfrac1{R_2}+\cdots$
- Capacitor: $Q=CV$, energy $\frac12CV^2$
- Force on a charge: $\vec F=q(\vec E+\vec v\times\vec B)$
` },
  { id: "crystal-structures", title: "Crystal structures", subject: "Materials and chemistry", figures: [{ templateId: "crystal-plane", values: { plane: { h: 1, k: 1, l: 1 }, showIndices: true, showIntercepts: true } }, { templateId: "crystal-plane", values: { direction: { u: 1, v: 1, w: 0 }, showIndices: true, showIntercepts: false } }], text: r`
| | Atoms per cell | Coordination number | Packing factor | Edge and atomic radius |
|---|---|---|---|---|
| Simple cubic | 1 | 6 | 0.52 | $a=2R$ |
| BCC | 2 | 8 | 0.68 | $a=4R/\sqrt3$ |
| FCC | 4 | 12 | 0.74 | $a=2R\sqrt2$ |
| HCP | 6 | 12 | 0.74 | $a=2R,\;c/a\approx1.633$ |

- Density: $\rho=\dfrac{nA}{V_CN_A}$ with $n$ atoms per cell and $A$ in g/mol
- Cubic planes: $d_{hkl}=\dfrac{a}{\sqrt{h^2+k^2+l^2}}$. Bragg's law: $n\lambda=2d\sin\theta$
- Miller indices of a plane: take the intercepts in units of the cell edges, invert them, then clear fractions
` },
  { id: "materials-formulas", title: "Mechanical behaviour, diffusion and phases", subject: "Materials and chemistry", text: r`
- Engineering stress $\sigma=F/A_0$, strain $\varepsilon=\Delta l/l_0$, elastic range $\sigma=E\varepsilon$
- Poisson's ratio $\nu=-\varepsilon_x/\varepsilon_z$, shear modulus $G=\dfrac{E}{2(1+\nu)}$ for an isotropic material
- True stress $\sigma_T=\sigma(1+\varepsilon)$ and true strain $\varepsilon_T=\ln(1+\varepsilon)$, both up to necking
- Resolved shear stress $\tau_R=\sigma\cos\phi\cos\lambda$. Hall–Petch $\sigma_y=\sigma_0+k_yd^{-1/2}$
- Fracture toughness $K_{Ic}=Y\sigma_c\sqrt{\pi a}$
- Fick's first law $J=-D\dfrac{dC}{dx}$. Second law $\dfrac{\partial C}{\partial t}=D\dfrac{\partial^2C}{\partial x^2}$. Temperature $D=D_0e^{-Q_d/RT}$
- Lever rule: the fraction of a phase is the length of the **opposite** arm of the tie line divided by its whole length
` },
  { id: "probability", title: "Probability and statistics", subject: "Computing and statistics", text: r`
- $P(A\cup B)=P(A)+P(B)-P(A\cap B)$
- Conditional: $P(A\mid B)=\dfrac{P(A\cap B)}{P(B)}$. Bayes: $P(A\mid B)=\dfrac{P(B\mid A)P(A)}{P(B)}$
- Expected value $E[X]=\sum xP(x)$, variance $\operatorname{Var}(X)=E[X^2]-E[X]^2$
- Sample mean $\bar x=\frac1n\sum x_i$, sample variance $s^2=\frac{1}{n-1}\sum(x_i-\bar x)^2$
- Binomial: $P(k)=\binom nkp^k(1-p)^{n-k}$, mean $np$, variance $np(1-p)$
- Normal: $z=\dfrac{x-\mu}{\sigma}$. About 68 %, 95 % and 99.7 % lie within 1, 2 and 3 standard deviations
` },
  { id: "algorithms", title: "Running times", subject: "Computing and statistics", text: r`
From slow to fast growth: $1<\log n<n<n\log n<n^2<2^n<n!$

| Operation | Average | Worst |
|---|---|---|
| Array access | $O(1)$ | $O(1)$ |
| Binary search, sorted array | $O(\log n)$ | $O(\log n)$ |
| Hash table lookup | $O(1)$ | $O(n)$ |
| Balanced search tree | $O(\log n)$ | $O(\log n)$ |
| Merge sort | $O(n\log n)$ | $O(n\log n)$ |
| Quicksort | $O(n\log n)$ | $O(n^2)$ |
| Breadth-first or depth-first search | $O(V+E)$ | $O(V+E)$ |
` },
  { id: "learning", title: "Machine learning and reinforcement learning", subject: "Computing and statistics", text: r`
- Neuron: $y=\phi(\vec w\cdot\vec x+b)$. Sigmoid $\sigma(z)=\dfrac{1}{1+e^{-z}}$ with $\sigma'=\sigma(1-\sigma)$. ReLU $\max(0,z)$
- Softmax: $p_i=\dfrac{e^{z_i}}{\sum_je^{z_j}}$. Cross-entropy: $-\sum_iy_i\ln p_i$
- Gradient descent: $\theta\leftarrow\theta-\eta\nabla_\theta J$
- Attention: $\operatorname{softmax}\!\left(\dfrac{QK^T}{\sqrt{d_k}}\right)V$
- Discounted return: $G_t=\sum_{k\ge0}\gamma^kr_{t+k}$. Value: $V^\pi(s)=E_\pi[G_t\mid s_t=s]$
- Bellman: $Q^\pi(s,a)=E[r+\gamma V^\pi(s')]$
` },
  { id: "laplace", title: "Laplace transforms and control", subject: "Mathematics", text: r`
$F(s)=\displaystyle\int_0^\infty f(t)\,e^{-st}\,dt$

| $f(t)$ | $F(s)$ | $f(t)$ | $F(s)$ |
|---|---|---|---|
| $\delta(t)$ | $1$ | $\sin\omega t$ | $\dfrac{\omega}{s^2+\omega^2}$ |
| $1$ | $\dfrac1s$ | $\cos\omega t$ | $\dfrac{s}{s^2+\omega^2}$ |
| $t^n$ | $\dfrac{n!}{s^{n+1}}$ | $f'(t)$ | $sF(s)-f(0)$ |
| $e^{at}$ | $\dfrac{1}{s-a}$ | $f''(t)$ | $s^2F(s)-sf(0)-f'(0)$ |
| $e^{at}f(t)$ | $F(s-a)$ | $f(t-a)\,u(t-a)$ | $e^{-as}F(s)$ |

- Second-order system: $\dfrac{\omega_n^2}{s^2+2\zeta\omega_ns+\omega_n^2}$, stable when every pole has a negative real part
- For $0<\zeta<1$: overshoot $e^{-\pi\zeta/\sqrt{1-\zeta^2}}$, 2 % settling time about $\dfrac{4}{\zeta\omega_n}$
- Feedback: $\dfrac{G}{1+GH}$ for a loop with negative feedback
` },
  { id: "fourier", title: "Fourier series and transform", subject: "Mathematics", text: r`
- Series, period $T$ and $\omega_0=2\pi/T$: $f(t)=\dfrac{a_0}{2}+\displaystyle\sum_{n\ge1}\big(a_n\cos n\omega_0t+b_n\sin n\omega_0t\big)$
- $a_n=\dfrac2T\displaystyle\int_T f(t)\cos n\omega_0t\,dt,\quad b_n=\dfrac2T\int_T f(t)\sin n\omega_0t\,dt$
- Transform: $F(\omega)=\displaystyle\int_{-\infty}^{\infty}f(t)\,e^{-i\omega t}\,dt$
- Inverse: $f(t)=\dfrac{1}{2\pi}\displaystyle\int_{-\infty}^{\infty}F(\omega)\,e^{i\omega t}\,d\omega$
- $f(t-a)\to e^{-i\omega a}F(\omega),\quad f'(t)\to i\omega F(\omega),\quad (f*g)(t)\to F(\omega)\,G(\omega)$
- Sampling: to recover a signal, sample faster than twice its highest frequency
` },
  { id: "logic-sets", title: "Logic and sets", subject: "Mathematics", text: r`
| $P$ | $Q$ | $P\land Q$ | $P\lor Q$ | $P\oplus Q$ | $P\Rightarrow Q$ |
|---|---|---|---|---|---|
| T | T | T | T | F | T |
| T | F | F | T | T | F |
| F | T | F | T | T | T |
| F | F | F | F | F | T |

- De Morgan: $\lnot(P\land Q)=\lnot P\lor\lnot Q$ and $\lnot(P\lor Q)=\lnot P\land\lnot Q$
- $P\Rightarrow Q$ is equivalent to its contrapositive $\lnot Q\Rightarrow\lnot P$, but not to its converse $Q\Rightarrow P$
- $A\cup B$: in either set. $A\cap B$: in both. $A\setminus B$: in $A$ and not in $B$
- Number sets: $\mathbb N\subset\mathbb Z\subset\mathbb Q\subset\mathbb R\subset\mathbb C$
` },
  { id: "greek-letters", title: "Greek letters", subject: "Mathematics", text: r`
| Letter | Name | Letter | Name | Letter | Name |
|---|---|---|---|---|---|
| $\alpha$ | alpha | $\iota$ | iota | $\rho$ | rho |
| $\beta$ | beta | $\kappa$ | kappa | $\sigma,\ \Sigma$ | sigma |
| $\gamma,\ \Gamma$ | gamma | $\lambda,\ \Lambda$ | lambda | $\tau$ | tau |
| $\delta,\ \Delta$ | delta | $\mu$ | mu | $\upsilon$ | upsilon |
| $\varepsilon$ | epsilon | $\nu$ | nu | $\phi,\ \Phi$ | phi |
| $\zeta$ | zeta | $\xi,\ \Xi$ | xi | $\chi$ | chi |
| $\eta$ | eta | $o$ | omicron | $\psi,\ \Psi$ | psi |
| $\theta,\ \Theta$ | theta | $\pi,\ \Pi$ | pi | $\omega,\ \Omega$ | omega |
` },
  { id: "rotations", title: "Rotations and robot poses", subject: "Physics", text: r`
- In the plane: $R(\theta)=\begin{bmatrix}\cos\theta&-\sin\theta\\\sin\theta&\cos\theta\end{bmatrix}$, counterclockwise for $\theta>0$
- $R_x=\begin{bmatrix}1&0&0\\0&c&-s\\0&s&c\end{bmatrix},\; R_y=\begin{bmatrix}c&0&s\\0&1&0\\-s&0&c\end{bmatrix},\; R_z=\begin{bmatrix}c&-s&0\\s&c&0\\0&0&1\end{bmatrix}$ with $c=\cos\theta,\ s=\sin\theta$
- Every rotation matrix has $R^{-1}=R^T$ and $\det R=1$
- Pose: $T=\begin{bmatrix}R&\vec p\\0&1\end{bmatrix},\quad T^{-1}=\begin{bmatrix}R^T&-R^T\vec p\\0&1\end{bmatrix}$
- Unit quaternion for angle $\theta$ about the unit axis $\hat n$: $q=\big(\cos\tfrac\theta2,\ \hat n\sin\tfrac\theta2\big)$. $q$ and $-q$ are the same rotation
- Two-link arm: $x=l_1\cos\theta_1+l_2\cos(\theta_1+\theta_2),\quad y=l_1\sin\theta_1+l_2\sin(\theta_1+\theta_2)$
` },
  { id: "thermodynamics", title: "Thermodynamics", subject: "Physics", text: r`
- First law: $\Delta U=Q-W$, with $Q$ the heat added to the system and $W$ the work done **by** the system
- Ideal gas: $pV=nRT$, with $T$ in kelvin
- Heating: $Q=mc\,\Delta T$. Change of phase: $Q=mL$
- Work by a gas: $W=\displaystyle\int p\,dV$. At constant $T$ for an ideal gas: $W=nRT\ln(V_2/V_1)$
- Entropy: $\Delta S=\displaystyle\int\frac{dQ_\text{rev}}{T}$, which never decreases for an isolated system
- Highest efficiency between two temperatures: $1-T_C/T_H$
- $\Delta G=\Delta H-T\Delta S$. At constant $T$ and $p$ a change can happen on its own when $\Delta G<0$
` },
];
export const findNote = (id: string) => NOTES.find(n => n.id === id);
