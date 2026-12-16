import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from style import COLORS, INK, plt, save, values  # noqa: E402

v = values()
figure, axes = plt.subplots(figsize=(7.6, 5.2), layout="constrained")
for i, s in enumerate(v["series"]):
    if len(s["x"]) != len(s["y"]) or len(s.get("error", s["y"])) != len(s["y"]):
        sys.exit("x, y and error must have the same length in every series.")
    axes.plot(s["x"], s["y"], marker="o" if v["markers"] else None, label=s["name"], color=COLORS[i])
    if "error" in s:
        axes.fill_between(s["x"], [a - b for a, b in zip(s["y"], s["error"])], [a + b for a, b in zip(s["y"], s["error"])], color=COLORS[i], alpha=0.2, linewidth=0)
if v["logX"]:
    axes.set_xscale("log")
if v["logY"]:
    axes.set_yscale("log")
axes.set(xlabel=v["xLabel"], ylabel=v["yLabel"])
axes.legend(frameon=False)
save(figure)
