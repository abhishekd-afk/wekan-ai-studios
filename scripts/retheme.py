"""One-off migration of the light coral stylesheets to the wekan.ai dark green palette.

Colours are remapped by the property they appear in: backgrounds become dark green
surfaces, text becomes light ink, borders become green lines, and the coral/rose
accent family becomes mint. Already-dark canvas colours keep their darkness.
"""
import colorsys
import re
import sys

ACCENT_H = 157 / 360


def parse(tok):
    if tok.startswith('#'):
        h = tok[1:]
        if len(h) in (3, 4):
            h = ''.join(c * 2 for c in h)
        r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
        a = int(h[6:8], 16) / 255 if len(h) == 8 else None
        return r, g, b, a
    nums = [float(x) for x in re.findall(r'[\d.]+', tok)]
    r, g, b = (n / 255 for n in nums[:3])
    return r, g, b, (nums[3] if len(nums) > 3 else None)


def fmt(r, g, b, a):
    r, g, b = (max(0, min(255, round(x * 255))) for x in (r, g, b))
    if a is None:
        return '#%02X%02X%02X' % (r, g, b)
    return 'rgba(%d, %d, %d, %s)' % (r, g, b, ('%.2f' % a).rstrip('0').rstrip('.') or '0')


def warm(h, s, l):
    deg = h * 360
    return s > 0.35 and (deg < 48 or deg > 320) and 0.12 < l < 0.97


def hls(h, l, s):
    return colorsys.hls_to_rgb(h, l, s)


def remap(tok, kind):
    r, g, b, a = parse(tok)
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    if a is not None and a < 1:
        # translucent overlays: white stays white (reads as a highlight on dark), warm tints become mint
        if warm(h, s, l):
            return fmt(*hls(ACCENT_H, 0.54, 0.66), a)
        if l < 0.2 and kind == 'bg':
            return fmt(0.02, 0.05, 0.04, a)
        if l > 0.85 and kind == 'bg' and a >= 0.45:
            return fmt(16 / 255, 23 / 255, 19 / 255, min(0.92, a))   # frosted white panel -> wekan --surface
        if l > 0.85 and kind == 'line' and a >= 0.45:
            return fmt(42 / 255, 58 / 255, 50 / 255, 1)
        return tok
    if warm(h, s, l):
        if kind == 'bg' and l > 0.88:
            return fmt(*hls(ACCENT_H, 0.09, 0.30), None)          # pastel coral wash -> deep mint wash
        if kind == 'text' and l < 0.5:
            return '#5FE8B4'                                       # dark coral text -> accent ink
        if l > 0.8:
            return fmt(*hls(ACCENT_H, 0.72, 0.62), None)
        return fmt(*hls(ACCENT_H, max(0.42, min(0.6, l)), 0.66), None)
    if kind == 'bg':
        if l > 0.55:
            # white -> wekan --surface-solid, off-whites -> --panel / lifted
            if l > 0.985:
                return '#111814'
            return '#121A16' if l > 0.95 else '#16201B' if l > 0.9 else '#1B2621'
        return fmt(*hls(150 / 360, min(l, 0.2) * 0.85, 0.2 if s < 0.4 else s), None)
    if kind == 'line':
        if l > 0.55:
            return '#1B2621' if l > 0.9 else '#2A3A32'
        return fmt(*hls(150 / 360, max(l, 0.14), 0.15), None)
    # text, fill, stroke
    if s > 0.35 and not warm(h, s, l):
        if l < 0.4:
            return fmt(*hls(h, 0.7, min(s, 0.6)), None)            # dark status colours -> readable on dark
        return tok
    if l < 0.62:
        nl = 0.925 - l * 0.55
        return fmt(*hls(145 / 360, nl, 0.12), None)
    return '#E8EDE9' if l > 0.9 else fmt(*hls(145 / 360, l, 0.12), None)


COLOR = re.compile(r'#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3,4}\b|rgba?\([^)]*\)')


def kind_of(prop):
    p = prop.strip().lower()
    if p.startswith('--'):
        return None
    if 'background' in p or p in ('box-shadow',):
        return 'bg' if 'background' in p else 'shadow'
    if 'border' in p or 'outline' in p or p in ('column-rule', 'text-decoration-color'):
        return 'line'
    if p in ('color', 'fill', 'stroke', 'caret-color', 'accent-color', 'stop-color', '-webkit-text-fill-color'):
        return 'text'
    return 'bg'


def transform(css):
    def decl(m):
        prop, val = m.group(1), m.group(2)
        k = kind_of(prop)
        if k is None or k == 'shadow':
            if k == 'shadow':
                val = COLOR.sub(lambda c: remap(c.group(0), 'bg') if warm(*colorsys.rgb_to_hls(*parse(c.group(0))[:3])) else c.group(0), val)
            return prop + ':' + val
        return prop + ':' + COLOR.sub(lambda c: remap(c.group(0), k), val)
    return re.sub(r'([\w-]+)\s*:([^;{}]+)', decl, css)


for path in sys.argv[1:]:
    src = open(path).read()
    open(path, 'w').write(transform(src))
    print('rethemed', path)
