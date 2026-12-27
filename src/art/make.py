"""Draws the two tiles that sit behind every page: film grain and a field of stars.
Both come from fixed seeds, so running this again gives the same files. Standard library only.
Run: python3 src/art/make.py"""
import pathlib, random, struct, zlib

here = pathlib.Path(__file__).resolve().parent


def png_grey_alpha(w, h, rows):
    """An 8-bit grey-and-alpha PNG from rows of [grey, alpha, grey, alpha, ...]."""
    raw = b''.join(b'\x00' + bytes(r) for r in rows)
    chunk = lambda kind, data: struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data))
    return (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 4, 0, 0, 0))
            + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b''))


# Grain: every pixel white or black and nearly transparent, so it speckles whatever colour lies underneath.
# Drawn at twice the size it is shown (128 pixels for a 64-pixel tile), which keeps it fine on a sharp screen.
r = random.Random(1973)
N = 128
rows = [[v for _ in range(N) for v in (255 if r.random() < .6 else 0, r.choices([0, 6, 12, 20, 30], [25, 30, 25, 15, 5])[0])] for _ in range(N)]
(here / 'grain.png').write_bytes(png_grey_alpha(N, N, rows))

# Stars: small dim dots, a few of them brighter, a few tinted. Kept clear of the edges so the tile repeats cleanly.
r = random.Random(1974)
T = 440
tints = ['#fdf1d8'] * 6 + ['#ffc531', '#22d8c4', '#ff9fc8']
dots = []
for _ in range(64):
    x, y, bright = r.uniform(4, T - 4), r.uniform(4, T - 4), r.random() < .12
    dots.append('<circle cx="%.1f" cy="%.1f" r="%.1f" fill="%s" opacity="%.2f"/>' % (
        x, y, r.uniform(.9, 1.2) if bright else r.uniform(.4, .8), r.choice(tints), r.uniform(.5, .8) if bright else r.uniform(.2, .5)))
(here / 'stars.svg').write_text(
    '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d">%s</svg>\n' % (T, T, T, T, ''.join(dots)))
print('grain.png', (here / 'grain.png').stat().st_size, 'stars.svg', (here / 'stars.svg').stat().st_size)
