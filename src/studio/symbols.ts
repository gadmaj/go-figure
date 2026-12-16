// Symbols that people and models type directly, as TeX. The formula font has no glyphs for the plain characters.
const GREEK = "α alpha β beta γ gamma δ delta ε varepsilon ϵ epsilon ζ zeta η eta θ theta ϑ vartheta ι iota κ kappa λ lambda μ mu µ mu ν nu ξ xi π pi ρ rho σ sigma ς varsigma τ tau υ upsilon φ varphi ϕ phi χ chi ψ psi ω omega Γ Gamma Δ Delta ∆ Delta Θ Theta Λ Lambda Ξ Xi Π Pi Σ Sigma Υ Upsilon Φ Phi Ψ Psi Ω Omega";
const MORE = "∞ infty ∂ partial ∇ nabla ∫ int ∮ oint ∑ sum ∏ prod √ surd ± pm ∓ mp × times ÷ div · cdot ⋅ cdot ∙ cdot • bullet ≤ leq ≥ geq ≠ neq ≈ approx ≅ cong ≃ simeq ∼ sim ≡ equiv ∝ propto ≪ ll ≫ gg → to ← leftarrow ↔ leftrightarrow ⇒ Rightarrow ⇐ Leftarrow ⇔ Leftrightarrow ↑ uparrow ↓ downarrow ↦ mapsto ∈ in ∉ notin ⊂ subset ⊆ subseteq ∪ cup ∩ cap ∅ emptyset ∀ forall ∃ exists ¬ neg ∧ wedge ∨ vee ⊕ oplus ⊗ otimes ⟂ perp ⊥ perp ∥ parallel ∠ angle … ldots ⋯ cdots ⋮ vdots ℏ hbar ℓ ell ⟨ langle ⟩ rangle";
const MAP = new Map<string, string>(), list = `${GREEK} ${MORE}`.split(" ");
for (let i = 0; i + 1 < list.length; i += 2) MAP.set(list[i]!, `\\${list[i + 1]} `);
const set = (from: string, to: string) => MAP.set(from, to);
set("°", "^\\circ "); set("−", "-"); set("–", "-"); set("—", "-"); set(" ", " "); set(" ", " "); set(" ", " "); set("′", "'"); set("″", "''"); set("½", "\\tfrac12 "); set("ℝ", "\\mathbb{R}"); set("ℂ", "\\mathbb{C}"); set("ℤ", "\\mathbb{Z}"); set("ℕ", "\\mathbb{N}");
const UP = "⁰¹²³⁴⁵⁶⁷⁸⁹", LOW = "₀₁₂₃₄₅₆₇₈₉"; [...UP].forEach((c, i) => set(c, `^${i}`)); [...LOW].forEach((c, i) => set(c, `_${i}`)); set("⁻", "^-"); set("⁺", "^+"); set("ₙ", "_n");
const odd = /[^\x00-\x7f]/g, some = /[^\x00-\x7f]/, plain = (c: string) => c.normalize("NFKD").replace(odd, "") || " ";
/** Runs such as a minus and a one in superscript become one exponent. */
const run = (chars: string, mark: string) => (s: string) => s.replace(new RegExp(`[${chars}]{2,}`, "g"), m => `${mark}{${[...m].map(c => MAP.get(c)!.slice(1)).join("")}}`);
const raised = run(`${UP}⁻⁺`, "^"), lowered = run(LOW, "_"), math = (s: string) => lowered(raised(s)).replace(odd, c => MAP.get(c) ?? plain(c));
const inWords = (s: string) => s.replace(odd, c => { const t = MAP.get(c); return !t ? plain(c) : /^[-' ]+$/.test(t) ? t : `$${t.trim()}$`; });
export const symbols = (tex: string) => !some.test(tex) ? tex : tex.split(/(\\text(?:bf|it|rm)?\{[^{}]*\})/).map(p => p.startsWith("\\text") ? inWords(p) : math(p)).join("");
