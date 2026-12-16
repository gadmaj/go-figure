import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from style import COLORS, INK, plt, save, values  # noqa: E402

v = values()
figure, axes = plt.subplots(figsize=(7.6, 5.2), layout="constrained")
axes.hist(v["values"], bins=v["bins"], color=COLORS[0], edgecolor="#111111", alpha=0.85)
if v["showMean"]:
    mean = sum(v["values"]) / len(v["values"])
    axes.axvline(mean, color=COLORS[1], linestyle="--", label=f"mean = {mean:.3g}")
    axes.legend(frameon=False)
axes.set(xlabel=v["xLabel"], ylabel="count")
save(figure)
