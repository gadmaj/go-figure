import type { PluginFrontendContext } from "learnharness-plugin-api";
import { registerPanel } from "./web/panel.ts";
import { registerQuestions } from "./web/question.ts";
import { firstRun, registerSettings } from "./web/settings.ts";
import { registerWaiting } from "./web/waiting.ts";
export function activate(ctx: PluginFrontendContext): void {
  registerQuestions(ctx); registerWaiting(ctx); registerPanel(ctx); registerSettings(ctx);
  void firstRun(ctx).catch(() => {}); // The settings page offers the same choices.
}
