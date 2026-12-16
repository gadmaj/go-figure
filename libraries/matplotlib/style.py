"""Shared look for the Matplotlib templates."""
import json
import sys

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

PAPER, INK, GRID = "#111111", "#ece6e2", "#2f3b40"
COLORS = ["#58c4dd", "#ffff00", "#83c167", "#fc6255", "#b189c6", "#ff862f"]
plt.rcParams.update({
    "figure.facecolor": PAPER, "axes.facecolor": PAPER, "savefig.facecolor": PAPER,
    "text.color": INK, "axes.labelcolor": INK, "axes.edgecolor": "#9a9a9a", "xtick.color": INK, "ytick.color": INK,
    "grid.color": GRID, "axes.grid": True, "axes.axisbelow": True, "font.family": "serif", "mathtext.fontset": "cm",
    "font.size": 14, "lines.linewidth": 2.6, "axes.prop_cycle": matplotlib.cycler(color=COLORS), "text.parse_math": False,
})


def values():
    with open(sys.argv[1], encoding="utf-8") as file:
        return json.load(file)


def save(figure):
    figure.savefig(sys.argv[2], dpi=160)
