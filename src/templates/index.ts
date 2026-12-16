import type { Template } from "./types.ts";
import { eutectic } from "./eutectic.ts";
import { linear } from "./linear.ts";
import { calculus } from "./calculus.ts";
import { physics } from "./physics.ts";
import { signals } from "./signals.ts";
import { solid } from "./solid.ts";
export const TEMPLATES: readonly Template[] = [eutectic, ...linear, ...calculus, ...physics, ...signals, ...solid];
