"""Join the six baked supporter sheets into assets/crowd/supporters-{color,mask}-v453.webp.  python3 pack.py <dir with color0..5.png, mask0..5.png> <out dir>"""
import sys, numpy as np
from PIL import Image
src, out = sys.argv[1].rstrip('/') + '/', sys.argv[2].rstrip('/') + '/'
def join(kind):
    rows = [np.asarray(Image.open(f'{src}{kind}{r}.png').convert('RGBA'), dtype=np.float32) for r in range(6)]
    return np.concatenate(rows, 0)
def bleed(a, steps=10):
    """carry edge colours into the empty area so mip levels do not darken the outline"""
    rgb, w = a[..., :3].copy(), (a[..., 3:] > 127).astype(np.float32)
    rgb *= w
    for _ in range(steps):
        s, n = np.zeros_like(rgb), np.zeros_like(w)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)):
            s += np.roll(rgb, (dy, dx), (0, 1)); n += np.roll(w, (dy, dx), (0, 1))
        new = (w < .5) & (n > 0)
        rgb = np.where(new, s / np.maximum(n, 1), rgb); w = np.where(new, 1, w)
    return rgb
color, mask = join('color'), join('mask')
c = np.concatenate([bleed(color), color[..., 3:]], -1).round().astype(np.uint8)
Image.fromarray(c, 'RGBA').save(out + 'supporters-color-v453.webp', quality=90, method=6, exact=True)
Image.fromarray(bleed(mask).round().astype(np.uint8), 'RGB').save(out + 'supporters-mask-v453.webp', lossless=True, method=6)
