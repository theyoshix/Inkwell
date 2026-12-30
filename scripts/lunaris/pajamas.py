"""Small Lunaris in her pajamas: makes src/assets/brand/lunaris-socks.webp and lunaris-bare.webp.

    python scripts/lunaris/pajamas.py [look.png]

Needs Pillow and NumPy, and the drawings in art/Lunaris Pixel (not in the repo). dots.py and sitting.py are Nocturne's, copied as they are.
Her head is the same, dot for dot, as in her other pictures, so the eyes come from those and lunaris-faces.webp goes with her too. The umbrella
and the socks drawn beside her are left out, and both outfits share everything above the knees, so only her feet change."""
import json, shutil, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
ART = ROOT / 'art/Lunaris Pixel'
MADE = ART / 'Made'
MADE.mkdir(exist_ok=True)
sys.path.insert(0, str(HERE))
from dots import dots, settled

read = lambda n: np.asarray(Image.open(ART / n).convert('RGBA')).copy()


def alone(a):
    """Only the largest piece: her, without what's beside her."""
    left, best = set(zip(*np.nonzero(a[..., 3]))), set()
    while left:
        todo = [left.pop()]; piece = set(todo)
        while todo:
            y, x = todo.pop()
            near = {(y + j, x + i) for j in (-1, 0, 1) for i in (-1, 0, 1)} & left; left -= near; piece |= near; todo += near
        best = max(best, piece, key=len)
    out = np.zeros_like(a); m = tuple(np.array(list(best)).T); out[m] = a[m]
    return out


def clean(a, top):
    """Her feet without what the drawing's background left on their edge: single dots go, and pale ones turn into outline."""
    def beside(): p = np.pad(a[..., 3] > 0, 1).astype(int); return p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]
    low = np.arange(len(a))[:, None] >= top
    for _ in range(3): a[low & (a[..., 3] > 0) & (beside() < 2)] = 0
    a[low & (a[..., 3] > 0) & (beside() < 4) & (a[..., :3].min(2) > 105)] = (88, 74, 60, 255)
    return a


usual = read('Umbrella closed 200px.png')
socks = settled(dots(ART / 'Lunaris Pajama.jpg'), usual)
drawn = dots(ART / 'Lunaris Pajama Barefoot.jpg'); bare = settled(drawn, socks)
# From the ankles down nothing's shared, or the socks' outline would show around her bare feet.
bare[158:] = drawn[158:]
socks[38:81, 74:138] = usual[38:81, 74:138]
socks = clean(alone(socks), 158); bare = clean(alone(bare), 158)
bare[:148] = socks[:148]
open_eyes = read('Lunaris 200px.png')
FROM = json.loads((HERE / 'sitting.json').read_text('utf8'))
for name, a in (('socks', socks), ('bare', bare)):
    Image.fromarray(a).save(MADE / f'{name}.png')
    for face, file in (('shut', 'Eyes closed 200px.png'), ('happy', 'Eyes closed smile 200px.png')):
        b, f = a.copy(), read(file); m = (f != open_eyes).any(2); m[90:] = False; b[m] = f[m]
        Image.fromarray(b).save(MADE / f'{name} {face}.png')
    p = lambda n: f'../../art/Lunaris Pixel/Made/{n}.png'
    c = FROM | {'art': {'up': p(name), 'down': p(name), 'shut': p(f'{name} shut'), 'happy': p(f'{name} happy')}, 'to': f'../../src/assets/brand/lunaris-{name}.webp'}
    made = HERE / f'{name}.tmp.json'; made.write_text(json.dumps(c), 'utf8')
    look = [str(Path(sys.argv[1]).with_stem(f'{Path(sys.argv[1]).stem}-{name}'))] if len(sys.argv) > 1 else []
    try: subprocess.run([sys.executable, str(HERE / 'sitting.py'), str(made), *look], check=True)
    finally: made.unlink()
shutil.copy(ART / 'lunaris-faces.webp', ROOT / 'src/assets/brand/lunaris-faces.webp')
