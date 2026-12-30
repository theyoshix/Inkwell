"""Cuts somebody small who's sitting into parts that can move, and puts those below each other in one picture.

    python scripts/sitting.py scripts/lunaris/sitting.json

The pictures are pixel art of the same size, with nothing behind them: with the umbrella up, with the eyes closed (once calm and once
happy), and with the umbrella set down. Whatever isn't different has to be the same in all of them, dot for dot. The .json says where the
parts are. Boxes are [left, top, right, bottom], and the last two aren't in it anymore.
  head   the boxes it's in. It's what drops on the beat, so it ends at the chin, and `not` is what's in those boxes but isn't the head
  sway   what swings: `in` and `not`, the row it hangs on to, how many rows away it swings all the way (up if that's below nought), how far
         that is, and `curl`, which is where its tip starts and how far that goes up and down
  bob    what floats up and down
  legs   for each one, the boxes, the row it hangs from, and how far it swings at the bottom
  flick  the tip of an ear: a box, and how far it goes
  gone   what's only in the picture with the umbrella set down, and floats in the other
  wiggle toes: boxes, and how far each goes to the right and down. With one more number it's a boot's tip, which turns around that column
  poses  pictures of them sitting in other ways, with the head in the same place: hugging their knees, and kneeling. They may go down past the
         row they sit on, as they're drawn that much higher
  like   another .json that has everything this one leaves out, for the same drawing in other clothes
  between  for getting there: three pictures on the way to the first of those poses, and three to the second. In the first of each their feet
         still dangle
  scene    any number of pictures for something she does from beginning to end, instead of all those: see scripts/changing.py
  front    a box where some of those (`of`) have something in front of the tail, which they come without
  patch    single dots painted onto the body, whether the umbrella's up or not: [left, top, color]
  beside   the picture with the umbrella set down, only without it. What's left is put next to them while they sit in another way
With `wiggle` there's one more part at the end, and with `poses` two more after that, then the six of `between`, and then `beside`. A picture may be wider than the usual 144 dots, for what's put down next to them: that's on
the left.
The rows of the picture that comes out are PARTS, in that order. See src/luna/sitting.ts and src-tauri/src/sitting.rs, which put her together.
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image

PARTS = ['sway'] * 5 + ['legs'] * 3 + ['umbrella up', 'umbrella down', 'awake', 'asleep', 'happy', 'flick']
file = Path(sys.argv[1]); c = json.loads(file.read_text('utf8'))
if 'like' in c: c = json.loads((file.parent / c['like']).read_text('utf8')) | c
if c.get('wiggle'): PARTS += ['toes']
if c.get('poses'): PARTS += ['hugging', 'kneeling']
if c.get('between'): PARTS += [f'{p} {i}' for p in ('hugging', 'kneeling') for i in (1, 2, 3)]
if c.get('beside'): PARTS += ['beside']
PARTS += [Path(p).stem.replace(' 200px', '') for p in c.get('scene', [])]
pic = lambda n: np.array(Image.open(file.parent / c['art'][n]).convert('RGBA'))
up, shut, happy, down = (pic(n) for n in ('up', 'shut', 'happy', 'down'))
H, W = up.shape[:2]
def inside(boxes, but=()):
    m = np.zeros((H, W), bool)
    for x0, y0, x1, y1 in boxes: m[y0:y1, x0:x1] = True
    for x0, y0, x1, y1 in but: m[y0:y1, x0:x1] = False
    return m
none = lambda: np.zeros((H, W, 4), np.uint8)
def only(a, m): o = none(); o[m] = a[m]; return o
def moved(a, by):
    """`by` says how far each dot goes: right, and down."""
    o = none()
    for y, x in zip(*np.nonzero(a[..., 3])):
        dx, dy = by(x, y)
        if 0 <= y + dy < H and 0 <= x + dx < W: o[y + dy, x + dx] = a[y, x]
    return o
def neat(a):
    """Where a row has gone one further than the next, a dot of the outline can stick out by itself."""
    s = a[..., 3] > 0; p = np.pad(s, 1).astype(int); by = p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]
    a[s & (by < 2)] = 0
def over(a, b): o = a.copy(); m = b[..., 3] > 0; o[m] = b[m]; return o

# With the umbrella set down there's nothing behind the head, so that one shows its shape.
head = inside(c['head']['in'], c['head'].get('not', ())) & (down[..., 3] > 0)
body_up, body_down = up.copy(), down.copy(); body_down[inside(c.get('gone', []))] = 0
poses = [np.array(Image.open(file.parent / p).convert('RGBA')) for p in (c.get('poses') or []) + (c.get('between') or []) + c.get('scene', [])]
if 'bob' in c:
    # What floats comes with `sway`, so a pose keeps only them: the largest piece of it.
    for b in poses:
        left, best = {(int(y), int(x)) for y, x in zip(*np.nonzero(b[..., 3]))}, set()
        while left:
            todo = [left.pop()]; piece = set(todo)
            while todo:
                y, x = todo.pop()
                near = {(y + j, x + i) for j in (-1, 0, 1) for i in (-1, 0, 1)} & left; left -= near; piece |= near; todo += near
            best = max(best, piece, key=len)
        m = np.ones(b.shape[:2], bool); m[tuple(np.array(list(best)).T)] = False; b[m] = 0
for body in (body_up, body_down, *poses):
    body[head] = 0; left = head.copy()
    # When the head drops, what's behind it shows. That can't be known, but it's only a dot or two, so it goes on the way it is above and beside.
    for _ in range(3):
        fill = body.copy(); done = left.copy()
        for y, x in zip(*np.nonzero(left)):
            for dy, dx in ((-1, 0), (0, -1), (0, 1)):
                if not left[y + dy, x + dx]: fill[y, x] = body[y + dy, x + dx]; done[y, x] = False; break
        body[:], left = fill, done
    # Her ears can go down, and then more of the umbrella shows.
    if body is body_up:
        for y, x in zip(*np.nonzero(left & (np.arange(H)[:, None] < 60))): body[y, x] = body[y - 1, x]

# What's in front of the tail stays, even if it's as dark.
front, scenes = c.get('front', {'in': [0, 0, 0, 0], 'of': []}), [Path(p).stem.replace(' 200px', '') for p in c.get('scene', [])]
ahead = {id(b): inside([front['in']]) for b, n in zip(poses[len(poses) - len(scenes):], scenes) if n in front['of']}
sway = [none() for _ in range(5)]
for s in c['sway']:
    m = inside(s['in'], s.get('not', ())) & (up[..., 3] > 0); a = only(up, m)
    for b in (body_up, body_down, *poses): b[m & ~ahead.get(id(b), np.zeros_like(m)) & (np.abs(b.astype(int) - up).max(2) < 70)] = 0
    for i in range(5):
        # First every row goes sideways as a whole, and then every column up or down, so nothing tears.
        k, tip = i / 2 - 1, s.get('curl'); b = moved(a, lambda x, y: (round(k * min(1, max(0, (y - s['from']) / s['reach'])) ** 1.5 * s['by']), 0))
        if tip: b = moved(b, lambda x, y: (0, round(k * max(0, (x - tip[0]) / 8) * tip[1])))
        if i != 2: neat(b)
        sway[i] = over(sway[i], b)
for i, b in enumerate(c.get('bob', [])):
    m = inside([b]); a = only(up, m); body_up[m] = 0
    for k in range(5): sway[k] = over(sway[k], moved(a, lambda x, y: (0, (k - 2) * (1 if i % 2 else -1))))

# Where one row went further than the next there can be a nick in the outline.
for b in sway:
    p = np.pad(b[..., 3] > 0, 1); a = b.copy()
    for y, x in zip(*np.nonzero(~p[1:-1, 1:-1] & (p[:-2, 1:-1].astype(int) + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:] > 2))): b[y, x] = a[y - 1, x] if a[y - 1, x, 3] else a[y + 1, x]

# Whatever's left all by itself was part of something that's been taken out.
for b in (body_up, body_down, *poses):
    p = np.pad(b[..., 3] > 0, 1).astype(int); near = sum(np.roll(p, (y, x), (0, 1)) for y in (-1, 0, 1) for x in (-1, 0, 1) if y or x)[1:-1, 1:-1]
    b[near < 2] = 0

legs = [inside(l['in'], l.get('not', ())) & (up[..., 3] > 0) for l in c['legs']]
swung = [moved(only(up, m), lambda x, y: (round(min(1, max(0, (y - l['from']) / (H * .2))) * l['by']), 0)) for m, l in zip(legs, c['legs'])]
still = [only(up, m) for m in legs]
for m in legs: body_up[m] = 0; body_down[m] = 0
for px, py, hue in c.get('patch', []):
    for b in (body_up, body_down): b[py, px] = (*bytes.fromhex(hue), 255)
more = []
if c.get('wiggle'):
    toes = over(still[0], still[1])
    for x0, y0, x1, y1, dx, dy, *heel in c['wiggle']:
        a = only(toes, inside([[x0, y0, x1, y1]])); m = a[..., 3] > 0
        # What the toes leave behind only shows where there's more of the foot next to it.
        if dy < 0 and not heel: m &= ~np.roll(m, -1, 0) | (np.roll(toes[..., 3], -1, 0) == 0)
        toes[m] = 0; toes = over(toes, moved(a, lambda x, y: (dx, round(dy * max(0, heel[0] - x) / (heel[0] - x0)) if heel else dy)))
    more = [toes]
legs = [over(still[0], still[1]), over(swung[0], still[1]), over(still[0], swung[1])]

face = lambda a: only(over(only(down, head), only(a, (a != up).any(2) & head)), head)
flick = only(down, head)
for x0, y0, x1, y1, by in c.get('flick', []):
    ear = flick[y0:y1, x0:x1].copy(); flick[y0:y1, x0:x1] = 0
    part = none(); part[y0:y1, x0:x1] = ear; flick = over(flick, moved(part, lambda x, y: (by, 0)))
parts = sway + legs + [body_up, body_down, only(down, head), face(shut), face(happy), flick] + more + poses
if c.get('beside'): b = np.array(Image.open(file.parent / c['beside']).convert('RGBA')); parts.append(only(down, (np.abs(down.astype(int) - b).max(2) > 0) & (down[..., 3] > 0) & ~head))
assert len(parts) == len(PARTS)

# Only as large as it has to be. The row she sits on and her middle are kept in the same place for everybody.
x0, y0, x1, y1 = c['crop']; out = np.concatenate([p[y0:y1, x0:x1] for p in parts])
for i, p in enumerate(parts):
    q = p.copy(); q[y0:y1, x0:x1] = 0
    if q.any(): print('cut off:', PARTS[i], np.argwhere(q[..., 3])[:3].tolist())
to = file.parent / c['to']; Image.fromarray(out).save(to, 'WEBP', lossless=True, quality=100, method=6)
print(to, f'{x1 - x0} x {y1 - y0}, {len(parts)} parts, sits on row {c["seat"] - y0}, {to.stat().st_size // 1024} KB')
if len(sys.argv) > 2:  # a look at all of them, put together
    show = Image.new('RGBA', (5 * W, 3 * H), (92, 104, 130, 255))
    for i in range(15):
        k = i % 5; n = (0, 0, 0, 1, 2)[k] if i < 5 else 0; f = none()
        for p in (parts[k], parts[5 + (i % 3 if i > 4 else 0)], parts[8 + (i > 9)]): f = over(f, p)
        f = over(f, moved(parts[10 + (i % 4 if i > 4 else 0)], lambda x, y: (0, n)))
        q = Image.fromarray(f); show.paste(q, (k * W, i // 5 * H), q)
    show.resize((show.width * 2, show.height * 2), 0).save(sys.argv[2])
