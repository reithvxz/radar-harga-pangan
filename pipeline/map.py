"""Turns the province borders of Natural Earth (public domain) into the grid of pillars for the map. Run once."""
import json, sys
from matplotlib.path import Path
import numpy as np

STEP = 0.24
RENAME = {"Bangka-Belitung": "KEPULAUAN BANGKA BELITUNG", "Jakarta Raya": "DKI JAKARTA", "Yogyakarta": "DAERAH ISTIMEWA YOGYAKARTA"}
names = json.load(open("lib/data/prices.json"))["provinces"]
index = {n["key"]: i for i, n in enumerate(names)}

shapes = []
for f in json.load(open(sys.argv[1]))["features"]:
    if f["properties"].get("admin") != "Indonesia":
        continue
    n = f["properties"]["name"]
    g = f["geometry"]
    polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
    shapes.append((index[RENAME.get(n, n.upper())], [Path(p[0]) for p in polys], [np.array(p[0]) for p in polys]))

points, seen = [], set()
xs, ys = np.arange(95.0, 141.2, STEP), np.arange(-11.1, 6.2, STEP)
grid = np.array([(x, y) for y in ys for x in xs])
for i, paths, _ in shapes:
    inside = np.zeros(len(grid), bool)
    for p in paths:
        inside |= p.contains_points(grid)
    for x, y in grid[inside]:
        j = i
        # Natural Earth still draws North Kalimantan as part of East Kalimantan. The real border is close to this line.
        if names[i]["key"] == "KALIMANTAN TIMUR" and y > 1.6 + (x - 115) * 0.17:
            j = index["KALIMANTAN UTARA"]
        points.append((round(float(x), 2), round(float(y), 2), j))
        seen.add(j)
# Small islands can fall between the grid points. Every province gets at least four pillars.
count = {i: sum(p[2] == i for p in points) for i in range(len(names))}
for i, _, rings in shapes:
    if count[i] < 4:
        big = sorted(rings, key=lambda r: -np.ptp(r[:, 0]) * np.ptp(r[:, 1]))
        have = [p for p in points if p[2] == i]
        for r in big:
            c = r.mean(0)
            if len(have) >= 4:
                break
            if all(np.hypot(c[0] - q[0], c[1] - q[1]) > STEP * 0.95 for q in points):
                q = (round(float(c[0]), 2), round(float(c[1]), 2), i)
                points.append(q)
                have.append(q)
        count[i] = len(have)
assert all(count.values()), [names[i]["key"] for i, n in count.items() if not n]
json.dump(points, open("lib/data/map.json", "w"), separators=(",", ":"))
print(len(points), "pillars", {names[i]["name"]: n for i, n in count.items() if n < 6})
