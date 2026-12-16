// Draws "=" at many zooms, sizes and positions, to check that the browser never drops one of its bars. ?mode=transform|top|layer&stroke=0
import { Canvas } from "../../src/draw/canvas.ts";
const q = new URLSearchParams(location.search), mode = q.get("mode"), stroke = Number(q.get("stroke") ?? 0);
document.body.style.cssText = "margin:0;background:#000;overflow:hidden"; let k = 0;
for (let z = 0; z < 24; z++) for (const size of [14, 17, 18, 20, 22, 25]) for (let i = 0; i < 8; i++, k++) {
  const zoom = 0.45 + z * 0.035, c = new Canvas(); c.label("=", [40, 20], { size, color: "#ffffff" }); const t = c.tags()[0]!, d = document.createElement("div"), x = (k % 48) * 30 + 2, y = Math.floor(k / 48) * 34 + 2 + i / 8;
  d.innerHTML = t.svg(); (d.firstElementChild as SVGElement).style.cssText = "display:block;width:100%;height:100%;overflow:visible"; if (stroke) d.querySelectorAll("g").forEach(g => g.setAttribute("stroke-width", String(stroke)));
  d.style.cssText = `position:absolute;left:0;top:0;color:#fff;width:${t.width * zoom}px;height:${t.height * zoom}px;` + (mode === "top" ? `left:${x}px;top:${Math.round(y)}px` : `transform:translate(${x}px,${y}px)${mode === "layer" ? ";will-change:transform" : ""}`); document.body.append(d);
}
setTimeout(() => { const p = document.createElement("pre"); p.id = "o"; p.hidden = true; p.textContent = String(k); document.body.append(p); }, 800);
