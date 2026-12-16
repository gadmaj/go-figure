import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from style import COLORS, INK, plt, save, values  # noqa: E402
import numpy as np

v = values()
x, y = np.meshgrid(np.linspace(-3, 3, 200), np.linspace(-3, 3, 200))
surface = {"quadratic": lambda x, y: v["a"] * x**2 + v["b"] * y**2, "saddle": lambda x, y: v["a"] * x**2 - v["b"] * y**2,
           "gaussian": lambda x, y: np.exp(-(v["a"] * x**2 + v["b"] * y**2) / 2), "waves": lambda x, y: np.sin(v["a"] * x) * np.cos(v["b"] * y)}[v["surface"]]
figure, axes = plt.subplots(figsize=(7.6, 5.2), layout="constrained")
lines = axes.contour(x, y, surface(x, y), levels=12, cmap="viridis", linewidths=2)
if v["showValues"]:
    axes.clabel(lines, fontsize=10)
if v["showGradient"]:
    p, q = np.meshgrid(np.linspace(-2.7, 2.7, 10), np.linspace(-2.7, 2.7, 10))
    step = 1e-4
    u, w = (surface(p + step, q) - surface(p - step, q)) / (2 * step), (surface(p, q + step) - surface(p, q - step)) / (2 * step)
    size = np.hypot(u, w)
    size[size < 1e-9] = 1
    axes.quiver(p, q, u / size, w / size, color=COLORS[3], scale=26, width=0.004)
axes.set(xlabel="x", ylabel="y", aspect="equal")
save(figure)
