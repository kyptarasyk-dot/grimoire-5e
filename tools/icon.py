# Малює іконку застосунку (d20). Запуск: python tools/icon.py
import math, os
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app')
for n in (192, 512):
    N = n * 4
    im = Image.new('RGB', (N, N), '#6d1a1a')
    d = ImageDraw.Draw(im)
    P = lambda r, a: (N / 2 + r * N * math.sin(math.radians(a)), N / 2 - r * N * math.cos(math.radians(a)))
    o = [P(.36, a) for a in range(0, 360, 60)]
    t = [P(.2, a) for a in (0, 120, 240)]
    w = int(N * .016)
    d.polygon(o, fill='#8c2420')
    d.polygon(t, fill='#b5483c')
    lines = [(o[i], o[(i + 1) % 6]) for i in range(6)] + [(t[i], t[(i + 1) % 3]) for i in range(3)]
    lines += [(t[k], o[(2 * k + j) % 6]) for k in range(3) for j in (-1, 0, 1)]
    for a, b in lines:
        d.line([a, b], fill='#f0dcc0', width=w)
        for x, y in (a, b):
            d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill='#f0dcc0')
    im.resize((n, n), Image.LANCZOS).save(os.path.join(OUT, f'icon-{n}.png'))
