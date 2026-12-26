"""
Bake src/assets/sky/moon-face.webp: the side of the Moon we see, for Selene's sky.

Input: NASA's CGI Moon Kit (public domain, https://svs.gsfc.nasa.gov/4720/),
lroc_color_2k.jpg (color) and ldem_4.tif (height, km), in the folder given as
the first argument. Needs Pillow and numpy.

Output: three gray squares side by side, each the disc seen straight on with
north up: brightness, then the ground's slope toward the east and the north
(128 = level). moonfield.frag.glsl lights them; keep DISC and SLOPE in step.
"""
import site
import sys

sys.path.append(site.getusersitepackages())  # so `python -I` works too
import numpy as np
from PIL import Image

SIZE = 512
DISC = 0.48  # the disc's radius, as a share of a square
SLOPE = 0.22  # the steepest slope kept (rise over run)
RADIUS_KM = 1737.4


def sample(img, lon, lat):
    """Bilinear lookup in a whole-Moon map (longitude 0 in the middle)."""
    h, w = img.shape
    x = (lon / (2 * np.pi) + 0.5) * w - 0.5
    y = np.clip((0.5 - lat / np.pi) * h - 0.5, 0, h - 1.001)
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = x - x0, y - y0
    a, b = x0 % w, (x0 + 1) % w
    return (img[y0, a] * (1 - fx) + img[y0, b] * fx) * (1 - fy) + (img[y0 + 1, a] * (1 - fx) + img[y0 + 1, b] * fx) * fy


def main(src, out):
    color = np.asarray(Image.open(f"{src}/lroc_color_2k.jpg").convert("L"), dtype=float)
    height = np.asarray(Image.open(f"{src}/ldem_4.tif"), dtype=float)

    c = ((np.arange(SIZE) + 0.5) / SIZE - 0.5) / DISC
    x, y = np.meshgrid(c, -c)
    # Past the edge, repeat the edge: smaller mip levels then have no dark rim.
    r = np.hypot(x, y)
    k = np.where(r > 0.995, 0.995 / np.maximum(r, 1e-6), 1)
    x, y = x * k, y * k
    z = np.sqrt(1 - x * x - y * y)
    lat, lon = np.arcsin(y), np.arctan2(x, z)

    light = sample(color, lon, lat)
    lo, hi = np.percentile(light[r < 0.98], [0.2, 99.7])
    light = np.clip((light - lo) / (hi - lo), 0, 1)

    step = np.pi / height.shape[0]  # one height pixel, radians
    run = 2 * step * RADIUS_KM
    dlon = step / np.maximum(np.cos(lat), 0.05)
    east = (sample(height, lon + dlon, lat) - sample(height, lon - dlon, lat)) / run
    north = (sample(height, lon, lat + step) - sample(height, lon, lat - step)) / run
    print("slope percentiles 50/90/99/99.9:", np.percentile(np.abs(east[r < 0.95]), [50, 90, 99, 99.9]).round(3))

    pack = lambda s: np.clip(s / SLOPE, -1, 1) * 127 + 128
    sheet = np.hstack([light * 255, pack(east), pack(north)]).round().astype(np.uint8)
    Image.fromarray(sheet).convert("RGB").save(out, quality=86, method=6)


main(sys.argv[1], sys.argv[2])
