"""Builds video/data.js from the atlas itself. Nothing is downloaded and no line is drawn by hand.

    python3 video/tools/build_data.py        (run from the top folder of the repository)

Geometry: the Series 3 plates, ride/data/tracks.bin and four rides (1869, 1938, 1979, Brightline).
Years:    the source map dates track only by period. Inside each period this script lets lines grow
          outward from track that is already there, at an even number of miles a year. The order of lines
          inside a period is therefore illustrative. Baltimore goes first: the atlas names the Baltimore and Ohio
          as the first American railroad to carry the public. Closing years are the ones in ride/data (also spread,
          see ride/README.md). Nothing here is random, so the output is always the same.
"""
import heapq, json, math, re, struct
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'video' / 'data.js'


def plate(n):
    s = (ROOT / f'passenger-rail-atlas-plate-{n}.html').read_text(encoding='utf-8')
    svg = re.search(r'<svg[^>]*class="map".*?</svg>', s, re.S)[0]
    at = lambda t, k: (re.search(rf'\b{k}="([^"]*)"', t) or [0, ''])[1]
    return [{k: at(t, k) for k in ('d', 'stroke', 'data-tip')} for t in re.findall(r'<path[^>]*>', svg)]


def tip(p, start):
    return next(q['d'] for q in p if q['data-tip'].startswith(start))


def polys(d):
    out = []
    for s in d.split('M')[1:]:
        v = [float(x) for x in re.findall(r'-?\d+\.?\d*', s)]
        if len(v) >= 4:
            out.append(list(zip(v[::2], v[1::2])))
    return out


def ride(i):
    r = json.loads((ROOT / f'ride/data/rides/{i}.json').read_text())
    p = [v / 100 for v in r['pts']]
    return list(zip(p[::2], p[1::2])), {s[0]: s[1] for s in r['st']}


length = lambda p: sum(math.dist(a, b) for a, b in zip(p, p[1:]))


class Near:
    """Nearest-point lookup on a grid."""
    def __init__(self, pts, cell=4):
        self.c, self.g = cell, defaultdict(list)
        for p in pts:
            self.g[int(p[0] // cell), int(p[1] // cell)].append(p)

    def dist(self, p, most=1e9):
        if not self.g:
            return most
        cx, cy, best, r = int(p[0] // self.c), int(p[1] // self.c), most, 0
        while r <= 260 and (r - 1) * self.c < best:
            for i in range(cx - r, cx + r + 1):
                for j in ((cy - r, cy + r) if abs(i - cx) != r else range(cy - r, cy + r + 1)):
                    for q in self.g.get((i, j), ()):
                        best = min(best, math.dist(p, q))
            r += 1
        return best


def grow(lines, seeds, y0, y1, first=None):
    """Gives each line an opening year in [y0, y1) and turns it to face away from where it starts."""
    key = lambda p: (round(p[0], 1), round(p[1], 1))
    near, edges = Near(seeds), defaultdict(list)
    for i, l in enumerate(lines):
        a, b, w = key(l[0]), key(l[-1]), length(l)
        edges[a].append((b, w)); edges[b].append((a, w))
    dist, seen = {}, set()
    for n in sorted(edges):                       # one connected piece at a time
        if n in seen:
            continue
        piece, stack = [], [n]
        seen.add(n)
        while stack:
            u = stack.pop(); piece.append(u)
            for v, _ in edges[u]:
                if v not in seen:
                    seen.add(v); stack.append(v)
        d0 = {u: near.dist(u) + (6 if first and math.dist(u, first) > 6 else 0) for u in piece}
        touch = [u for u in piece if d0[u] < (6.6 if first else .6)] or [min(piece, key=lambda u: (d0[u], u))]
        heap = [(d0[u], u) for u in touch]
        for d, u in heap:
            dist[u] = d
        heapq.heapify(heap)
        while heap:
            d, u = heapq.heappop(heap)
            if d > dist[u]:
                continue
            for v, w in edges[u]:
                if d + w < dist.get(v, 1e9):
                    dist[v] = d + w; heapq.heappush(heap, (d + w, v))
    order = []
    for i, l in enumerate(lines):
        a, b = dist[key(l[0])], dist[key(l[-1])]
        if b < a:
            l = l[::-1]
        order.append((min(a, b), i, l))
    order.sort(key=lambda o: o[:2])
    total, run, out = sum(length(o[2]) for o in order), 0, {}
    for _, i, l in order:
        out[i] = (y0 + (y1 - y0) * run / total, l); run += length(l)
    return [out[i] for i in range(len(lines))]


# ---------- read ----------
p31, p35, p36 = plate('3-1'), plate('3-5'), plate('3-6')
raw = (ROOT / 'ride/data/tracks.bin').read_bytes()
tracks, o = [], 4
for _ in range(struct.unpack_from('<I', raw)[0]):
    k, a, g, c = struct.unpack_from('<4H', raw, o); o += 8
    v = struct.unpack_from(f'<{2 * c}H', raw, o); o += 4 * c
    tracks.append((k, a, g, [(v[i] / 50, v[i + 1] / 50) for i in range(0, 2 * c, 2)]))
S = json.loads((ROOT / 'ride/data/stations.json').read_text())
city = lambda *c: [tuple(S[x]['p']) for x in c]

# ---------- the 1869 line opens on its own dates ----------
# Known in the repo: Central Pacific broke ground 1863, Cheyenne 1867, rails met May 10, 1869.
# The Union Pacific's start is not in the repo, so its pace from Cheyenne to Promontory is run backward to Omaha.
pac, st = ride('overland-1869')
MEET, L69, CHY = 1869.36, length(pac), 1867.5
PRO, CY = st['PRO9'] / st['SAC9'] * L69, st['CYS9'] / st['SAC9'] * L69
UP0 = CHY - CY / ((PRO - CY) / (MEET - CHY))
cum = [0]
for a, b in zip(pac, pac[1:]):
    cum.append(cum[-1] + math.dist(a, b))
on_pac = Near(pac, 2)


def pac_year(p):
    s = cum[min(range(len(pac)), key=lambda i: math.dist(pac[i], p))]
    return UP0 + (MEET - UP0) * s / PRO if s <= PRO else MEET - (MEET - 1863) * (s - PRO) / (L69 - PRO)


# ---------- opening years ----------
BINS = [(1830, 1840), (1841, 1850), (1851, 1860), (1861, 1869), (1870, 1880), (1881, 1890), (1891, 1900), (1901, 1916)]
rail, seeds = [], city('BAL', 'NYP', 'BOS', 'CHS') + [(864.1, 250.4), (798.5, 445.8)]   # plate 3.1 ports; last two: Philadelphia, Savannah
for y0, y1 in BINS:
    group = [t for t in tracks if t[0] < 2 and y0 <= t[1] <= y1]
    if y0 == 1861:
        P = [t for t in group if max(p[0] for p in t[3]) < 511.5 and max(on_pac.dist(p, 9) for p in t[3]) < .8]
        group = [t for t in group if not any(t is p for p in P)]
        for t in P:
            a, b = pac_year(t[3][0]), pac_year(t[3][-1])
            rail.append((min(a, b), t[2], t[3] if a <= b else t[3][::-1]))
    # years as printed run to the end of the last one
    for t, (y, l) in zip(group, grow([t[3] for t in group], seeds, y0, min(y1, 1916) + (1 if y1 < 1916 else 0), city('BAL')[0] if y0 == 1830 else None)):
        rail.append((y, t[2], l))
    seeds = seeds + [p for t in group for p in t[3]]
    if y0 == 1861:
        seeds += pac
roads = [t[3] for t in tracks if t[0] == 2]
roads = grow(roads, city('NYP', 'CHI', 'LAX', 'ATL', 'DEN', 'SEA', 'KCY') + [(498.7, 443.2), (780.4, 243.4)]
             + city('IND', 'LVL9', 'NVL9', 'BHM'), 1957, 1986)

# ---------- Amtrak: plate 3.5 for 1971 to 2008, plate 3.6 for today ----------
hub = city('CHI', 'NYP', 'LAX')
kept = grow(polys(tip(p35, 'Day-one route (1971) still')), hub, 1971, 1972)
lost = grow(polys(tip(p35, 'Day-one route (1971) gone')), hub, 1971, 1972)
added = grow(polys(tip(p35, 'Amtrak route added')), hub, 1973, 2008)   # years between are not in the repo
now = polys(tip(p36, 'Amtrak route, 2026'))

flat = lambda p: [round(v, 2) for q in p for v in q]
line = lambda p: flat(p)
bl, bs = ride('brightline-b')
data = dict(
    base=dict(near=p31[0]['d'], us=p31[1]['d'], lakes=p31[2]['d'], states=next(q['d'] for q in p31 if q['stroke'] == '#d6d8db')),
    rail=[[round(y, 2), g, flat(l)] for y, g, l in rail],
    roads=[[round(y, 2), 0, flat(l)] for y, l in roads],
    kept=[[round(y, 2), 0, flat(l)] for y, l in kept], lost=[[round(y, 2), 1979, flat(l)] for y, l in lost],
    added=[[round(y, 2), 0, flat(l)] for y, l in added], now=[[2009, 0, flat(l)] for l in now],
    paths=dict(pacific=line(pac), century=line(ride('century-1938')[0]), floridian=line(ride('floridian-1979')[0]),
               brightline=line(bl), tampa=line(polys(tip(p36, 'Tampa to Orlando'))[0])),
    pacific=dict(meet=round(PRO / L69, 4), up=round(UP0, 2), cp=1863, year=MEET),
    brightline=dict(stops=bs))
OUT.write_text('// Made by tools/build_data.py. Do not edit.\nwindow.ATLAS=' + json.dumps(data, separators=(',', ':')) + ';\n')
MI = 4884.754525638644 / 1609.344
for y in (1830.99, 1840.99, 1860.99, 1869.99, 1880.99, 1900.99, 1916, 1945, 1970, 2026):
    print(int(y), round(sum(length(l) for a, g, l in rail if a <= y and not (g and g <= y)) * MI), 'miles drawn')
print('pacific', data['pacific'], 'brightline', bs, 'size', OUT.stat().st_size)
