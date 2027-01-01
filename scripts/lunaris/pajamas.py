"""Small Lunaris in her pajamas: makes src/assets/brand/lunaris-pajamas.webp and src/features/smallLunaris/pajamas.json.

    python scripts/lunaris/pajamas.py [look.png]

Needs Pillow and NumPy, and the drawings in art/Lunaris Pixel (not in the repo): Pajamas/Frames is her in paw socks, Pajamas-Barefoot/Frames without
them, and the socks that lie beside her come from Lunaris Pajama Barefoot.jpg. dots.py and sitting.py are Nocturne's, copied as they are, and so is
the way she lies down and stretches (napping.py and stretching.py there).

Every drawing is 200 by 200 dots and she sits on row 147 of it. What comes out is one picture with all the parts packed into it, without the empty
space around them, and a list that says for each part where it is in there and where it goes: [x, y, wide, high, left, top]. Left and top are
counted from column 8 and row 4 of the drawing. Her head is the same in all of them, so lunaris-faces.webp goes with everything but lying down and stretching."""
import json, shutil, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
ART, BRAND = ROOT / 'art/Lunaris Pixel', ROOT / 'src/assets/brand'
MADE = ART / 'Made'
MADE.mkdir(exist_ok=True)
sys.path.insert(0, str(HERE))
from dots import dots

N, X0, Y0, X1, Y1 = 200, 8, 4, 192, 198
SEAT = 147
y, x = np.mgrid[:N, :N]
read = lambda n: np.asarray(Image.open(ART / n).convert('RGBA')).copy()
empty = lambda: np.zeros((N, N, 4), np.uint8)
only = lambda a, m: np.where(m[..., None], a, 0).astype(np.uint8)
there = lambda a: a[..., 3] > 0
apart = lambda a, b: np.abs(a[..., :3].astype(int) - b[..., :3]).max(2)


def over(*all):
    out = all[0].copy()
    for a in all[1:]: out[there(a)] = a[there(a)]
    return out


def moved(a, dx, dy):
    out = empty(); m = there(a); j, i = y[m] + dy, x[m] + dx; ok = (j >= 0) & (j < N) & (i >= 0) & (i < N)
    out[j[ok], i[ok]] = a[m][ok]
    return out


def pieces(mask):
    """Everything that hangs together, largest first."""
    left, out = {(int(j), int(i)) for j, i in zip(*np.nonzero(mask))}, []
    while left:
        todo = [left.pop()]; piece = set(todo)
        while todo:
            j, i = todo.pop()
            near = {(j + b, i + a) for b in (-1, 0, 1) for a in (-1, 0, 1)} & left; left -= near; piece |= near; todo += near
        out.append(piece)
    return sorted(out, key=len, reverse=True)


def whole(a, least=20):
    """Without the crumbs."""
    out = a.copy()
    for p in pieces(there(a))[1:]:
        if len(p) < least:
            for j, i in p: out[j, i] = 0
    return out


FEET = {'socks': 'Pajamas/Frames', 'bare': 'Pajamas-Barefoot/Frames'}
sits = {n: read(f'{f}/26 No umbrella.png') for n, f in FEET.items()}
parts = {}

# ---- sitting, hugging her knees, kneeling, kicking, and her socks coming off: sitting.py cuts those
open_eyes = read('Lunaris 200px.png')
FROM = json.loads((HERE / 'sitting.json').read_text('utf8'))
SITS = [*(f'tail {i}' for i in range(5)), 'legs', 'kicks left', 'kicks right', None, 'body', 'head awake', 'head asleep', 'head happy', 'head flick']
POSES = {'hug 4': '05 Hug 4', 'kneel 4': '09 Kneel 4'}
WAYS = {'hug 1': '02 Hug 1', 'hug 2': '03 Hug 2', 'hug 3': '04 Hug 3', 'kneel 1': '06 Kneel 1', 'kneel 2': '07 Kneel 2', 'kneel 3': '08 Kneel 3'}
OFF = {'one sock': '23 One sock', 'other sock': '24 Other sock', 'holds': '25 Holds'}
for name, folder in FEET.items():
    a = sits[name]; Image.fromarray(a).save(MADE / f'{name}.png')
    for face, file in (('shut', 'Eyes closed 200px.png'), ('happy', 'Eyes closed smile 200px.png')):
        b, f = a.copy(), read(file); m = (f != open_eyes).any(2); m[90:] = False; b[m] = f[m]
        Image.fromarray(b).save(MADE / f'{name} {face}.png')
    p, q = (lambda n: f'../../art/Lunaris Pixel/Made/{n}.png'), (lambda n: f'../../art/Lunaris Pixel/{folder}/{n}.png')
    scene = {'kick': '16 Kick', **(OFF if name == 'socks' else {})}
    c = FROM | {'crop': [X0, Y0, X1, Y1], 'art': {'up': p(name), 'down': p(name), 'shut': p(f'{name} shut'), 'happy': p(f'{name} happy')}, 'to': f'../../art/Lunaris Pixel/Made/{name} parts.webp',
                'poses': [q(n) for n in POSES.values()], 'between': [q(n) for n in WAYS.values()], 'scene': [q(n) for n in scene.values()]}
    made = HERE / f'{name}.tmp.json'; made.write_text(json.dumps(c), 'utf8')
    try: subprocess.run([sys.executable, str(HERE / 'sitting.py'), str(made)], check=True)
    finally: made.unlink()
    cut = read(f'Made/{name} parts.webp'); high = Y1 - Y0
    for i, n in enumerate([*SITS, *POSES, *WAYS, *scene]):
        if not n: continue
        a = empty(); a[Y0:Y1, X0:X1] = cut[i * high:(i + 1) * high]
        # Her tail and her head are the same whatever's on her feet.
        if n.startswith(('tail', 'head')): parts.setdefault(n, a)
        else: parts[n if n in OFF else f'{name} {n}'] = a

# ---- her socks beside her
hue = sits['socks'][(y > 168) & there(sits['socks'])][:, :3].astype(int)
drawn = dots(ART / 'Lunaris Pajama Barefoot.jpg'); two = []
for p in pieces(there(drawn) & (x > 99) & (y > 150))[:2]:
    a = empty()
    for j, i in p: a[j, i] = (*hue[np.abs(hue - drawn[j, i, :3].astype(int)).sum(1).argmin()], 255)
    q = np.argwhere(there(a)); (t, l), (b, r) = q.min(0), q.max(0) + 1; two.append(a[t:b, l:r])
two.sort(key=lambda a: a.shape[1], reverse=True)


def lay(a, left, bottom=SEAT):
    """With its lowest row just over the edge she sits on."""
    out = empty(); h, w = a.shape[:2]; out[bottom - h:bottom, left:left + w] = a
    return out


flat = [np.rot90(a, k) for a, k in zip(two, (1, 3))]
parts['pile 1'] = lay(flat[0], 20)
parts['pile 2'] = over(lay(flat[0], 20), lay(two[1], 30, SEAT - 4))
# The one in her hand, and her without it.
a = parts['holds']; r, g, b = (a[..., i].astype(int) for i in range(3)); m = there(a) & (x < 48) & (y > 103) & (r - b < 75)
big = np.zeros((N, N), bool); big[tuple(np.array(list(pieces(m)[0])).T)] = True
# Its pink pads are nearly the color of her skin, but her foot's farther to the right.
big |= there(a) & (x < 42) & (y > 112) & (y < 143)
# And what's between her fingers.
big |= there(a) & (x < 48) & (y > 98) & (y <= 112) & (b > 125) & (r - b < 75)
parts['held sock'], parts['holds'] = only(a, big), whole(only(a, ~big))

# ---- stretching and lying down. Her umbrella stays at home.
# The ends of her hair swing with her tail while she sits. Here her arms are in front of where they'd be, so it's the tail by itself.
for i in range(5):
    a = parts[f'tail {i}']; big = np.zeros((N, N), bool); big[tuple(np.array(list(pieces(there(a))[0])).T)] = True; parts[f'only tail {i}'] = only(a, big)
tail = there(parts['only tail 2'])
for name, folder in FEET.items():
    base = sits[name]
    for i in (1, 2, 3, 4):
        a = read(f'{folder}/{11 + i} Stretch {i}.png')
        a[(x >= 112) & (y >= 116) & ~there(base)] = 0
        a[tail & (apart(a, parts['tail 2']) < 70) & (x >= 118)] = 0
        parts[f'{name} stretch {i}'] = whole(a)
    for n, by in (('rises', -2), ('higher', 1)):
        # Shorter or taller at her waist.
        a = parts[f'{name} stretch 1']; w = 118; up = np.roll(only(a, y < w), -by, 0)
        if by > 0: up[w - by:w] = a[w - 1]
        parts[f'{name} {n}'] = over(only(a, y >= w if by > 0 else y >= w - by), up)
    for n, file, by in (('sleeps', '10 Sleep', 0), ('drowsy', '11 Drowsy', -1)): parts[f'{name} {n}'] = moved(read(f'{folder}/{file}.png'), by, 5)
    a = parts[f'{name} sleeps']; ear = (x >= 179) & (y >= 101) & (y <= 121); parts[f'{name} sleeps flick'] = over(only(a, ~ear), moved(only(a, ear), -1, -1))
# They're behind her then, so nothing of them comes out below her.
hers = there(parts['bare sleeps']) | there(parts['bare drowsy']); parts['pile behind'] = whole(only(parts['pile 2'], np.cumsum(hers, 0) == 0), 4)
# Her tail comes over her hip from behind, where her pants begin: two dots above her and with an edge. What would be behind her is left out.
# In lunaris-nap it starts where her skirt needs it, which on pants is the back of her thigh.
back = there(parts['socks sleeps']); back = np.where(back.any(0), back.argmax(0), 999) - 2
nap = read('lunaris-nap.webp')
for i in range(9):
    a = empty(); q = nap[i * 194:(i + 1) * 194, :N - X0]; a[Y0:Y0 + 194, X0:X0 + q.shape[1]] = q; a = moved(a, 22, -9)
    a[(y < back) | ((y < 114) & (x > 87))] = 0; a[(y == back) & there(a)] = (34, 18, 28, 255); parts[f'lying tail {i}'] = a
# So she's in two parts: what her tail lies on is drawn before it, her shirt's hem too, and the rest of her after it.
under = (x < 85) | ((x < 106) & (y >= 131)) | np.any([there(parts[f'lying tail {i}']) for i in range(9)], 0)
for name in FEET:
    parts[f'{name} lies'] = only(parts[f'{name} sleeps'], under)
    for n in ('sleeps', 'sleeps flick', 'drowsy'): parts[f'{name} {n}'] = only(parts[f'{name} {n}'], ~under)

# ---- packed: the highest first, in rows
where, rows, WIDE = {}, [], 768
boxes = {}
for n, a in parts.items():
    q = np.argwhere(there(a)); (t, l), (b, r) = q.min(0), q.max(0) + 1; boxes[n] = (l, t, r - l, b - t)
    if l < X0 or r > X1 or t < Y0 or b > Y1: print('sticks out:', n, (l, t, r, b))
left = top = row = 0; sheet = np.zeros((4096, WIDE, 4), np.uint8)
for n in sorted(boxes, key=lambda n: -boxes[n][3]):
    l, t, w, h = map(int, boxes[n])
    if left + w > WIDE: left, top, row = 0, top + row, 0
    sheet[top:top + h, left:left + w] = parts[n][t:t + h, l:l + w]; where[n] = [left, top, w, h, l - X0, t - Y0]; left += w; row = max(row, h)
TO = BRAND / 'lunaris-pajamas.webp'
Image.fromarray(sheet[:top + row]).save(TO, 'WEBP', lossless=True, quality=100, method=6)
(ROOT / 'src/features/smallLunaris/pajamas.json').write_text('{\n' + ',\n'.join(f'  {json.dumps(n)}: {json.dumps(where[n])}' for n in parts) + '\n}\n', 'utf8', newline='\n')
shutil.copy(ART / 'lunaris-faces.webp', BRAND / 'lunaris-faces.webp')
print(TO.name, f'{WIDE} x {top + row}, {len(parts)} parts, {TO.stat().st_size // 1024} KB')

if len(sys.argv) > 1:  # a look at all of them, put together
    SHOW = [[t, f'{f} legs', f'{f} body', 'head awake'] for t in ('tail 0', 'tail 4') for f in FEET]
    SHOW += [['tail 2', f'{f} {k}', f'{f} body', 'head happy'] for f in FEET for k in ('kicks left', 'kicks right')]
    for f in FEET:
        pile = ['pile 2'] if f == 'bare' else []
        SHOW += [['tail 3', *pile, f'{f} {n}', 'head awake'] for n in ('hug 1', 'hug 2', 'hug 3', 'hug 4', 'kneel 1', 'kneel 2', 'kneel 3', 'kneel 4', 'kick')]
        SHOW += [['only tail 0', *pile, f'{f} {n}'] for n in ('stretch 1', 'stretch 2', 'stretch 3', 'stretch 4', 'rises', 'higher')]
        SHOW += [[*(['pile behind'] if pile else []), f'{f} lies', f'lying tail {i}', f'{f} {n}'] for n in ('sleeps', 'drowsy') for i in range(9)] + [[f'{f} lies', 'lying tail 1', f'{f} sleeps flick']]
    SHOW += [['tail 1', 'one sock', 'head awake'], ['tail 1', 'pile 1', 'other sock', 'head awake'], ['tail 1', 'pile 1', 'holds', 'held sock', 'head awake'], ['tail 1', 'pile 2', 'holds', 'head awake']]
    C = 8; show = Image.new('RGBA', (C * N, (len(SHOW) + C - 1) // C * N), (92, 104, 130, 255))
    for i, s in enumerate(SHOW): q = Image.fromarray(over(*(parts[n] for n in s))); show.paste(q, (i % C * N, i // C * N), q)
    show.resize((show.width * 2, show.height * 2), 0).save(sys.argv[1])
