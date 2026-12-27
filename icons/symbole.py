# Zeichnet das App-Symbol: drei Balken für Schwimmen, Rad und Laufen
from pathlib import Path
from PIL import Image, ImageDraw


def icon(size, pad):
    w = size * 4
    im = Image.new('RGB', (w, w), '#151413')
    d = ImageDraw.Draw(im)
    a = w * pad
    inner = w - 2 * a
    gap = inner * .08
    bar = (inner - 2 * gap) / 3
    for n, (color, h) in enumerate([('#00a0bf', .45), ('#f4c222', .72), ('#e0442a', 1)]):
        x = a + n * (bar + gap)
        d.rounded_rectangle([x, w - a - inner * h, x + bar, w - a], radius=bar * .22, fill=color)
    return im.resize((size, size), Image.LANCZOS)


here = Path(__file__).parent
for name, size, pad in [('icon-192', 192, .2), ('icon-512', 512, .2), ('maskable-512', 512, .27)]:
    icon(size, pad).save(here / f'{name}.png', optimize=True)
