# Makes the numbers in src/studio/water.ts: uv run --with CoolProp python tools/water.py
# Compact water/steam table: saturation line and a superheat/compressed grid. SI in, engineering units out.
from CoolProp.CoolProp import PropsSI
def r(v, n=5): return float(f'{v:.{n}g}')
sat = []
for T in [0.01, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 120, 140, 160, 180, 200, 220, 240, 260, 280, 300, 320, 340, 350, 360, 367, 371, 373, 373.8]:
    K = T + 273.15; row = [T, r(PropsSI('P', 'T', K, 'Q', 0, 'Water') / 1000)]
    for k, f in (('D', lambda d: 1 / d), ('H', lambda h: h / 1000), ('S', lambda s: s / 1000)):
        row += [r(f(PropsSI(k, 'T', K, 'Q', q, 'Water'))) for q in (0, 1)]
    sat.append(row)
P = [5, 10, 20, 50, 100, 200, 500, 1000, 2000, 4000, 6000, 8000, 10000, 12500, 15000, 20000, 25000]
grid = []
for p in P:
    ts = PropsSI('T', 'P', p * 1000, 'Q', 1, 'Water') - 273.15 if p < 22064 else 380.0
    row = []
    for i in range(9):  # from saturation to 800 C, finer near saturation
        T = ts + 1e-4 + (800 - ts) * (i / 8) ** 1.6
        K = T + 273.15
        row.append([r(T), r(1 / PropsSI('D', 'P', p * 1000, 'T', K, 'Water')), r(PropsSI('H', 'P', p * 1000, 'T', K, 'Water') / 1000), r(PropsSI('S', 'P', p * 1000, 'T', K, 'Water') / 1000)])
    grid.append([p, row])
import json
s = json.dumps({'sat': sat, 'steam': grid}, separators=(',', ':'))
print(len(s)); open('water.json', 'w').write(s)
