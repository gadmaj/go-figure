import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from style import COLORS, INK, plt, save, values  # noqa: E402

v = values()
if len(v["names"]) != len(v["values"]):
    sys.exit("names and values must have the same length.")
figure, axes = plt.subplots(figsize=(7.6, 5.2), layout="constrained")
bars = axes.bar(range(len(v["names"])), v["values"], color=COLORS[0], width=0.62)
axes.set_xticks(range(len(v["names"])), v["names"])
if v["showValues"]:
    axes.bar_label(bars, padding=3)
axes.set_ylabel(v["yLabel"])
save(figure)
