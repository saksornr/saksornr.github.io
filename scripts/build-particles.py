"""Generate assets/field.bin, the particle data behind the home page story.

  pip install numpy scipy pillow shapely
  python scripts/build-particles.py countries-10m.json

The argument is the TopoJSON from the npm package `world-atlas` (Natural Earth,
public domain). Every particle gets a place in two pictures:

  portrait  weighted Voronoi stippling of assets/saksorn-ruangtanusak.png
  thailand  dots inside the border, denser around larger cities (illustrative)

Layout, N particles, little endian:
  uint16 portrait_xy[N][2] | uint16 thailand_xy[N][2] | uint8 size_rgb[N][4]
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from shapely import contains_xy
from shapely.geometry import shape

N = 20000
ROOT = Path(__file__).resolve().parent.parent
rng = np.random.default_rng(7)


def smooth(a, lo, hi):
    t = np.clip((a - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def portrait():
    im = Image.open(ROOT / "assets/saksorn-ruangtanusak.png").convert("RGB")
    rgb = np.asarray(im, float) / 255
    h, w, _ = rgb.shape
    # The backdrop is a vertical grey ramp, so the side columns describe it.
    side = np.concatenate([rgb[:, :12], rgb[:, -12:]], 1)
    back = np.median(side, axis=1, keepdims=True)
    lum = rgb @ [0.299, 0.587, 0.114]
    chroma = rgb.max(2) - rgb.min(2)
    fg = (np.abs(rgb - back).max(2) > 0.07) | (chroma > 0.06)
    fg = ndi.binary_opening(fg, iterations=2)
    lab, n = ndi.label(fg)
    fg = lab == 1 + np.argmax(ndi.sum(fg, lab, range(1, n + 1)))
    fg = ndi.binary_fill_holes(fg)
    mask = ndi.gaussian_filter(fg.astype(float), 1.0)

    # Local contrast keeps the glasses, eyes and mouth legible in few dots.
    soft = lum ** 0.72
    detail = soft - ndi.gaussian_filter(soft, 5)
    tone = np.clip(1.06 - soft - 1.3 * detail, 0, 1)
    yy, xx = np.mgrid[0:h, 0:w]
    neck = smooth(yy + 0.12 * np.abs(xx - w * 0.47), 500, 590)
    density = 0.012 + tone ** 2.1
    density *= 1 - 0.7 * neck                       # the shirt must not eat every dot
    density *= 1 - smooth(yy, h * 0.80, h * 0.995)   # dissolve at the bottom edge
    face = np.exp(-(((xx - 400) / 150) ** 2 + ((yy - 340) / 170) ** 2) ** 2)
    density *= 1 + 0.9 * face
    density *= mask

    k = 2
    d = ndi.zoom(density, k, order=1)
    H, W = d.shape
    gy, gx = np.nonzero(d > 1e-4)
    weight = d[gy, gx]
    px = np.column_stack([gx, gy]).astype(np.float32)
    pts = px[rng.choice(len(px), N, p=weight / weight.sum())] + rng.random((N, 2))
    for i in range(45):
        _, own = cKDTree(pts).query(px, workers=-1)
        m = np.bincount(own, weight, N)
        cx = np.bincount(own, weight * px[:, 0], N)
        cy = np.bincount(own, weight * px[:, 1], N)
        ok = m > 0
        pts[ok] = np.column_stack([cx[ok] / m[ok], cy[ok] / m[ok]])
    xi = np.clip((pts / k).astype(int), 0, [w - 1, h - 1])
    colour = rgb[xi[:, 1], xi[:, 0]]
    t = ndi.gaussian_filter(tone, 1.2)[xi[:, 1], xi[:, 0]]
    return pts / k / [w, h], 0.35 + 0.65 * t, colour


CITIES = [  # lon, lat, rough weight
    (100.52, 13.75, 30), (100.6, 13.95, 9), (100.6, 13.6, 6), (100.3, 13.8, 5), (100.98, 13.36, 5),
    (100.88, 12.95, 5), (101.25, 12.68, 3), (102.1, 14.97, 6), (102.83, 16.44, 5), (102.8, 17.41, 4),
    (104.85, 15.24, 5), (103.1, 14.99, 3.5), (103.49, 14.88, 3.5), (104.33, 15.12, 3.5), (103.65, 16.05, 3.5),
    (103.3, 16.18, 2.5), (104.14, 17.16, 3), (104.78, 17.4, 1.8), (102.74, 17.88, 1.5), (101.72, 17.49, 1.6),
    (98.98, 18.79, 6), (99.83, 19.91, 3.5), (99.49, 18.29, 2), (99.01, 18.57, 1.3), (100.77, 18.78, 1.2),
    (100.14, 18.14, 1.2), (99.9, 19.17, 1.3), (100.26, 16.82, 2.6), (99.82, 17.0, 1.6), (100.12, 15.7, 2.6),
    (99.52, 16.48, 1.8), (98.57, 16.71, 1), (101.16, 16.42, 2.4), (100.65, 14.8, 2.2), (100.57, 14.35, 2.6),
    (99.53, 14.02, 2), (99.82, 13.54, 2.4), (99.95, 13.11, 1.4), (99.8, 12.57, 1.3), (102.1, 12.61, 1.3),
    (101.37, 14.05, 1.6), (102.06, 13.82, 1.2), (99.18, 10.49, 1.2), (99.33, 9.14, 2.6), (99.96, 8.43, 3.6),
    (98.39, 7.88, 2.4), (98.9, 8.08, 1.6), (99.61, 7.56, 1.6), (100.08, 7.62, 1.3), (100.47, 7.01, 4.4),
    (101.25, 6.87, 1.9), (101.28, 6.54, 1.4), (101.8, 6.42, 2), (100.07, 6.62, .9), (97.97, 19.3, .5),
]


def thailand(path):
    topo = json.loads(Path(path).read_text())
    sx, sy = topo["transform"]["scale"]
    tx, ty = topo["transform"]["translate"]
    arcs = []
    for arc in topo["arcs"]:
        a = np.cumsum(np.array(arc), 0)
        arcs.append((a * [sx, sy] + [tx, ty]).tolist())
    geo = next(g for g in topo["objects"]["countries"]["geometries"] if g.get("id") == "764")

    def ring(ids):
        out = []
        for i in ids:
            part = arcs[i] if i >= 0 else arcs[~i][::-1]
            out += part[1:] if out else part
        return out

    polys = geo["arcs"] if geo["type"] == "MultiPolygon" else [geo["arcs"]]
    border = shape({"type": "MultiPolygon", "coordinates": [[ring(r) for r in p] for p in polys]})
    x0, y0, x1, y1 = border.bounds
    step = 0.012
    gx, gy = np.meshgrid(np.arange(x0, x1, step), np.arange(y0, y1, step))
    inside = contains_xy(border, gx, gy)
    d = np.full(gx.shape, 0.22)
    for lon, lat, p in CITIES:
        r2 = ((gx - lon) * 0.965) ** 2 + (gy - lat) ** 2
        d += p * (0.55 * np.exp(-r2 / 0.012) + 0.075 * np.exp(-r2 / 0.16))
    edge = inside & ~ndi.binary_erosion(inside, iterations=2)
    d = np.minimum(d, 7) * inside + edge * 1.0
    px = np.column_stack([gx[d > 0], gy[d > 0]])
    w = d[d > 0]
    pts = px[rng.choice(len(px), N, p=w / w.sum())] + (rng.random((N, 2)) - .5) * step
    for _ in range(6):
        _, own = cKDTree(pts).query(px, workers=-1)
        m = np.bincount(own, w, N)
        ok = m > 0
        c = np.column_stack([np.bincount(own, w * px[:, i], N) for i in (0, 1)])
        pts[ok] = c[ok] / m[ok, None]
    # Keep true proportions, height normalised to 1.
    lat0 = np.cos(np.radians((y0 + y1) / 2))
    x = (pts[:, 0] - (x0 + x1) / 2) * lat0 / (y1 - y0) + 0.5
    return np.column_stack([x, (y1 - pts[:, 1]) / (y1 - y0)])


def order(p):  # similar heights share an index, so one picture pours into the other
    return np.argsort(p[:, 1] + rng.normal(0, 0.05, len(p)))


face, size, colour = portrait()
land = thailand(sys.argv[1])
i, j = order(face), order(land)
mix = rng.permutation(N)
face, size, colour, land = face[i][mix], size[i][mix], colour[i][mix], land[j][mix]
u16 = lambda a: (np.clip(a, 0, 1) * 65535).round().astype("<u2").tobytes()
u8 = (np.clip(np.column_stack([size, colour]), 0, 1) * 255).round().astype("u1").tobytes()
(ROOT / "assets/field.bin").write_bytes(u16(face) + u16(land) + u8)
