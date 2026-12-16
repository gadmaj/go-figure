# Draws the made-up sheets in tools/bench/sheets: python3 tools/bench/sheets.py tools/bench/sheets
# Rough, made-up problem sheets: skewed, grey, low resolution, with a neighbour problem and a pencilled answer.
import math, random, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
out = sys.argv[1]; random.seed(4)
def font(n, hand=False):
    import glob
    c = (glob.glob('/usr/share/fonts/**/*Serif*Regular*.ttf', recursive=True) or glob.glob('/usr/share/fonts/**/*.ttf', recursive=True))
    i = (glob.glob('/usr/share/fonts/**/*Serif*Italic*.ttf', recursive=True) or c)
    return ImageFont.truetype((i if hand else c)[0], n)
class Sheet:
    def __init__(s): s.im = Image.new('L', (1100, 1000), 236); s.d = ImageDraw.Draw(s.im)
    def line(s, pts, w=3, c=40, wob=1.6):
        for a, b in zip(pts, pts[1:]):
            n = max(2, int(math.dist(a, b) / 14)); q = [(a[0] + (b[0] - a[0]) * i / n + random.uniform(-wob, wob), a[1] + (b[1] - a[1]) * i / n + random.uniform(-wob, wob)) for i in range(n + 1)]; s.d.line(q, fill=c, width=w, joint='curve')
    def arrow(s, a, b, w=3, c=40):
        s.line([a, b], w, c); t = math.atan2(b[1] - a[1], b[0] - a[0])
        for k in (2.6, -2.6): s.line([b, (b[0] + 17 * math.cos(t + k), b[1] + 17 * math.sin(t + k))], w, c, 0.6)
    def text(s, p, t, n=25, c=35, hand=False): s.d.text(p, t, font=font(n, hand), fill=c)
    def circle(s, c, r, w=3, k=40): s.line([(c[0] + r * math.cos(i / 24 * 2 * math.pi), c[1] + r * math.sin(i / 24 * 2 * math.pi)) for i in range(25)], w, k, 1)
    def save(s, name, turn):
        g = s.im.rotate(turn, expand=False, fillcolor=205, resample=Image.BICUBIC); w, h = g.size; px = g.load()
        for y in range(h):
            for x in range(w): px[x, y] = max(0, min(255, int(px[x, y] - 34 * (x / w) - 18 * (y / h) + random.gauss(0, 9))))
        g.filter(ImageFilter.GaussianBlur(1.1)).resize((660, 600)).quantize(24).save(f'{out}/{name}.png', optimize=True)
# 1. Overhanging beam, with a pencilled answer
s = Sheet(); s.text((50, 40), '3. The beam below carries a uniform load and a point load.'); s.text((50, 75), '    Find the reactions at A and B.')
s.line([(170, 330), (900, 330)], 8); s.line([(170, 334), (148, 372), (192, 372), (170, 334)]); s.circle((690, 350), 14); s.line([(650, 368), (730, 368)]); s.line([(130, 374), (210, 374)])
for x in range(170, 431, 52): s.arrow((x, 250), (x, 322))
s.line([(170, 250), (430, 250)]); s.text((240, 210), '3 kN/m'); s.arrow((900, 220), (900, 322), 4); s.text((915, 225), '8 kN'); s.text((120, 385), 'A'); s.text((735, 385), 'B')
for a, b, t in ((170, 430, '2 m'), (430, 690, '2 m'), (690, 900, '1.5 m')): s.arrow((a + 3, 450), (b - 3, 450), 2); s.arrow((b - 3, 450), (a + 3, 450), 2); s.text(((a + b) // 2 - 24, 460), t)
s.text((330, 535), 'ans: RA = 1.5 kN , RB = 12.5 kN', 30, 110, True); s.text((50, 640), '4. Two blocks hang from a pulley. Find the acceleration.'); s.circle((500, 760), 50); s.line([(450, 760), (450, 900)]); s.line([(550, 760), (550, 860)]); s.line([(420, 900), (480, 900), (480, 950), (420, 950), (420, 900)]); s.line([(520, 860), (580, 860), (580, 910), (520, 910), (520, 860)]); s.text((428, 910), '4 kg', 20); s.text((528, 870), '6 kg', 20); s.save('beam', 2.3)
# 2. Gas cycle on a p-V diagram
s = Sheet(); s.text((50, 40), '7. One mole of an ideal gas is taken round the cycle shown.'); s.text((50, 75), '    Step 3-1 is isothermal. Find the net work.')
s.arrow((250, 780), (250, 180)); s.arrow((250, 780), (950, 780)); s.text((170, 170), 'p (kPa)'); s.text((870, 800), 'V (m3)')
P = lambda v, p: (250 + v * 11000, 780 - p * 1.25)
a, b, c = P(0.01, 400), P(0.04, 400), P(0.04, 100); s.line([a, b], 4); s.line([b, c], 4); s.line([P(v / 1000, 4 / (v / 1000)) for v in range(10, 41, 3)] , 4)
s.arrow(P(0.022, 400), P(0.027, 400), 4); s.arrow(P(0.04, 270), P(0.04, 230), 4); s.arrow(P(0.0205, 195), P(0.0185, 216), 4)
for q, t, d in ((a, '1', (-12, -42)), (b, '2', (6, -42)), (c, '3', (12, -8))): s.d.ellipse((q[0] - 7, q[1] - 7, q[0] + 7, q[1] + 7), fill=30); s.text((q[0] + d[0], q[1] + d[1]), t, 28)
for v, t in ((0.01, '0.01'), (0.04, '0.04')): s.line([P(v, 0), P(v, 6)]); s.text((P(v, 0)[0] - 24, 790), t, 22)
for p, t in ((100, '100'), (400, '400')): s.line([P(0, p), P(0.0006, p)]); s.text((190, P(0, p)[1] - 14), t, 22)
s.text((560, 560), 'Wnet = 6.45 kJ', 30, 110, True); s.save('cycle', -1.8)
# 3. Weighted network, with the shortest path traced in pencil
s = Sheet(); s.text((50, 40), '12. Use Dijkstra\'s algorithm to find the shortest route'); s.text((50, 75), '     from P to U in the network.')
N = {'P': (150, 480), 'Q': (390, 270), 'R': (390, 690), 'S': (660, 270), 'T': (660, 690), 'U': (900, 480)}
for x, y, w in (('P', 'Q', 7), ('P', 'R', 3), ('R', 'Q', 2), ('Q', 'S', 4), ('R', 'T', 8), ('Q', 'T', 5), ('S', 'U', 6), ('T', 'U', 2), ('S', 'T', 1)):
    s.line([N[x], N[y]]); k = 0.42; m = (N[x][0] + (N[y][0] - N[x][0]) * k, N[x][1] + (N[y][1] - N[x][1]) * k); s.text((m[0] + 8, m[1] - 34), str(w), 27)
for a, b in (('P', 'R'), ('R', 'Q'), ('Q', 'S'), ('S', 'T'), ('T', 'U')): s.line([(N[a][0], N[a][1] + 9), (N[b][0], N[b][1] + 9)], 6, 150, 3)
for n, c in N.items(): s.d.ellipse((c[0] - 28, c[1] - 28, c[0] + 28, c[1] + 28), fill=232); s.circle(c, 28); s.text((c[0] - 10, c[1] - 16), n)
s.text((420, 850), 'shortest = 12', 30, 110, True); s.save('network', 1.4)
# 4. Inclined gate in a tank
s = Sheet(); s.text((50, 40), '5. The gate AB is 3 m long and 2 m wide. It is hinged at A.'); s.text((50, 75), '    Find the force of the water on the gate.')
s.line([(120, 250), (560, 250)], 2); s.line([(120, 200), (120, 800), (980, 800)], 5); A, B = (560, 400), (790, 800); s.line([A, B], 9); s.line([(560, 180), A], 5); s.circle(A, 11)
for y in (300, 360, 420, 480, 540, 600, 660, 720): s.line([(150 + (y % 80), y), (200 + (y % 80), y)], 2, 140)
s.text((580, 372), 'A (hinge)'); s.text((805, 760), 'B'); s.arrow((490, 250), (490, 400), 2); s.arrow((490, 400), (490, 250), 2); s.text((420, 310), '1.5 m'); s.line([(470, 400), (550, 400)], 2); s.text((700, 560), '3 m'); s.text((690, 765), '60'); s.d.ellipse((722, 762, 729, 769), outline=40); s.line([(745, 722), (728, 742), (718, 770), (716, 798)], 2); s.text((210, 222), 'free surface', 22); s.save('gate', -2.6)
