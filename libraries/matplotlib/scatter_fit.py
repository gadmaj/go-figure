import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from style import COLORS, INK, plt, save, values  # noqa: E402
import numpy as np

v = values()
if len(v["x"]) != len(v["y"]):
    sys.exit("x and y must have the same length.")
figure, axes = plt.subplots(figsize=(7.6, 5.2), layout="constrained")
axes.scatter(v["x"], v["y"], color=COLORS[0], s=48, zorder=3)
if v["showFit"]:
    if len(set(v["x"])) < 2:
        sys.exit("A fit needs at least two different x values.")
    slope, start = np.polyfit(v["x"], v["y"], 1)
    ends = np.array([min(v["x"]), max(v["x"])])
    axes.plot(ends, slope * ends + start, color=COLORS[1], label=f"slope = {slope:.3g}")
    axes.legend(frameon=False)
axes.set(xlabel=v["xLabel"], ylabel=v["yLabel"])
save(figure)
