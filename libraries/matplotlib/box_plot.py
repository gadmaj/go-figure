import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from style import COLORS, INK, plt, save, values  # noqa: E402

v = values()
figure, axes = plt.subplots(figsize=(7.6, 5.2), layout="constrained")
plot = axes.boxplot([g["values"] for g in v["groups"]], tick_labels=[g["name"] for g in v["groups"]], patch_artist=True, widths=0.5,
                    medianprops={"color": COLORS[1], "linewidth": 2.5}, whiskerprops={"color": INK}, capprops={"color": INK}, flierprops={"markeredgecolor": COLORS[3]})
for i, box in enumerate(plot["boxes"]):
    box.set(facecolor=COLORS[0] + "66", edgecolor=COLORS[0])
axes.set_ylabel(v["yLabel"])
save(figure)
