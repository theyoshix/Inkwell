"""Turns a drawing into the pixel art that scripts/sitting.py wants: 200 by 200 dots, with nothing behind it.

    python scripts/dots.py drawing.jpg out.png [the usual one.png] [--look look.png]

The drawing is square, on flat green or see-through, and drawn as if it had 200 by 200 dots, however large it is. Give it the picture this one was
made from as well (one that's been through here), and whatever hasn't changed is taken from that, dot for dot. A model never draws the same thing
twice, and without that everything would flicker. `--look` saves it large, on gray, with a line every 10 dots, to read places off for the .json."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

N = 200


def dots(path):
    p = Image.open(path)
    if p.width != p.height: raise SystemExit(f'{path} is {p.width} by {p.height}, but it has to be square')
    if p.width < N: raise SystemExit(f'{path} is smaller than {N} dots')
    clear = p.mode in ('RGBA', 'LA', 'P') and p.convert('RGBA').getchannel('A').getextrema()[0] < 128
    a = np.asarray(p.convert('RGBA')).astype(float); k = p.width / N
    # Only the middle of each dot: the edges are where they run into each other.
    at = lambda v: slice(int((v + .3) * k), max(int((v + .3) * k) + 1, int((v + .7) * k) + 1))
    a = np.array([[np.median(a[at(y), at(x)].reshape(-1, 4), 0) for x in range(N)] for y in range(N)])
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; most = np.maximum(r, b)
    if clear: on = a[..., 3] > 127
    else:
        on = ~((g > 90) & (g > r * 1.3) & (g > b * 1.3))
        if on.mean() > .95: raise SystemExit(f'{path} has no flat green or see-through background')
        # Green that got into the edge.
        rim = np.pad(~on, 1); rim = rim[:-2, 1:-1] | rim[2:, 1:-1] | rim[1:-1, :-2] | rim[1:-1, 2:]
        a[..., 1] = np.where(rim & (g > most + 4), most, g)
    out = np.zeros((N, N, 4), np.uint8); out[on] = np.dstack([a[..., :3].round(), np.full((N, N), 255)]).astype(np.uint8)[on]
    return out


def settled(a, base):
    """What's still the same comes from `base`."""
    on, was = a[..., 3] > 0, base[..., 3] > 0; both = on & was
    far = np.where(both, np.minimum(np.abs(a[..., :3].astype(int) - base[..., :3]).max(2), 60), np.where(on | was, 60, 0)).astype(float)
    p = np.pad(far, 1); around = sum(np.roll(p, (y, x), (0, 1)) for y in (-1, 0, 1) for x in (-1, 0, 1))[1:-1, 1:-1] / 9
    same = both & (far < 40) & (around < 20); out = a.copy(); out[same] = base[same]
    # A dot of outline here or there isn't a change, either.
    odd = on != was; p = np.pad(odd, 1).astype(int); near = sum(np.roll(p, (y, x), (0, 1)) for y in (-1, 0, 1) for x in (-1, 0, 1) if y or x)[1:-1, 1:-1]
    out[odd & (near < 2)] = base[odd & (near < 2)]
    return out


def look(a, to, k=6):
    im = Image.new('RGBA', (N, N), (92, 104, 130, 255)); im.alpha_composite(Image.fromarray(a)); im = im.resize((N * k, N * k), 0); pen = ImageDraw.Draw(im)
    for v in range(0, N, 10):
        hue = (255, 255, 255) if v % 50 == 0 else (150, 160, 184)
        pen.line([(v * k, 0), (v * k, N * k)], hue); pen.line([(0, v * k), (N * k, v * k)], hue)
        if v % 20 == 0: pen.text((v * k + 3, 2), str(v), 'white'); pen.text((3, v * k + 2), str(v), 'white')
    im.save(to)


if __name__ == '__main__':
    rest = sys.argv[1:]; shows = None
    if '--look' in rest: i = rest.index('--look'); shows = rest[i + 1]; del rest[i:i + 2]
    if len(rest) not in (2, 3): raise SystemExit(__doc__)
    a = dots(rest[0])
    if len(rest) == 3:
        base = np.asarray(Image.open(rest[2]).convert('RGBA'))
        if base.shape != a.shape: raise SystemExit(f'{rest[2]} hasn’t been through here yet')
        a = settled(a, base); print(int((a != base).any(2).sum()), 'dots are different')
    Image.fromarray(a).save(rest[1])
    y, x = np.nonzero(a[..., 3]); print(f'{Path(rest[1]).name}: from {x.min()}, {y.min()} to {x.max() + 1}, {y.max() + 1}')
    if shows: look(a, shows)
