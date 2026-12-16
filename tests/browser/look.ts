// Puts each template's still next to the same moment in the player, to compare by eye. ?ids=a,b
import { findTemplate } from "../../src/templates/index.ts";
import { renderSvg } from "../../src/templates/types.ts";
import { createPlayer } from "../../src/web/player.ts";
document.body.style.cssText = "margin:0;background:#333;display:grid;grid-template-columns:repeat(4,480px);gap:4px";
for (const id of new URLSearchParams(location.search).get("ids")!.split(",")) { const t = findTemplate(id)!, a = document.createElement("div"), b = document.createElement("div"); a.innerHTML = renderSvg(t, t.example); a.firstElementChild!.setAttribute("width", "480"); a.firstElementChild!.setAttribute("height", "328"); b.style.cssText = "position:relative;width:480px;height:328px"; document.body.append(a, b); createPlayer(b, t, t.example, t.still ?? 1, () => {}); }
setTimeout(() => { const p = document.createElement("pre"); p.id = "o"; p.hidden = true; p.textContent = "ok"; document.body.append(p); }, 800);
