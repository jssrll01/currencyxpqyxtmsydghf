#!/usr/bin/env python3
"""Generates the master SVG and all PNG icons with the standard library only."""
import math
import os
import struct
import zlib

OUT = 'public'
os.makedirs(OUT, exist_ok=True)

CX_E, CY_E = 278.0, 256.0
R_E, SW_E = 84.0, 32.0
BAR_DY = (-22.0, 22.0)
BAR_R = 10.0
BAR_X0 = CX_E - R_E - 26.0
BAR_X1 = CX_E + 30.0
RA, SWA = 178.0, 24.0
ARROWS = ((160.0, 35.0), (340.0, 215.0))
HEAD_W, HEAD_L = 32.0, 46.0
STOPS = [(0.0, (52, 211, 153)), (0.38, (16, 185, 129)), (0.72, (15, 157, 143)), (1.0, (13, 95, 128))]
WHITE = (244, 255, 250)
SHADOW = (5, 46, 58)


def pt(cx, cy, r, deg):
    a = math.radians(deg)
    return (cx + r * math.cos(a), cy - r * math.sin(a))


def arc_poly(cx, cy, r, w, a0, a1, n=72):
    outer = [pt(cx, cy, r + w / 2, a0 + (a1 - a0) * i / n) for i in range(n + 1)]
    inner = [pt(cx, cy, r - w / 2, a0 + (a1 - a0) * i / n) for i in range(n, -1, -1)]
    return outer + inner


def circle_poly(x, y, r, n=28):
    return [(x + r * math.cos(2 * math.pi * i / n), y + r * math.sin(2 * math.pi * i / n)) for i in range(n)]


def rect_poly(x0, y0, x1, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def head(a1):
    ex, ey = pt(256.0, 256.0, RA, a1)
    r = math.radians(a1)
    tx, ty = math.sin(r), math.cos(r)
    nx, ny = math.cos(r), -math.sin(r)
    return [(ex + nx * HEAD_W, ey + ny * HEAD_W), (ex - nx * HEAD_W, ey - ny * HEAD_W), (ex + tx * HEAD_L, ey + ty * HEAD_L)]


def euro_polys():
    polys = [arc_poly(CX_E, CY_E, R_E, SW_E, 45.0, 315.0)]
    for a in (45.0, 315.0):
        x, y = pt(CX_E, CY_E, R_E, a)
        polys.append(circle_poly(x, y, SW_E / 2))
    for dy in BAR_DY:
        y = CY_E + dy
        polys.append(rect_poly(BAR_X0, y - BAR_R, BAR_X1, y + BAR_R))
        polys.append(circle_poly(BAR_X0, y, BAR_R))
        polys.append(circle_poly(BAR_X1, y, BAR_R))
    return polys


def arrow_polys():
    polys = []
    for a0, a1 in ARROWS:
        polys.append(arc_poly(256.0, 256.0, RA, SWA, a0, a1))
        sx, sy = pt(256.0, 256.0, RA, a0)
        polys.append(circle_poly(sx, sy, SWA / 2))
        polys.append(head(a1))
    return polys


def rounded_rect(r, n=24):
    pts = []
    for cx, cy, start in [(512 - r, r, -90), (512 - r, 512 - r, 0), (r, 512 - r, 90), (r, r, 180)]:
        for i in range(n + 1):
            a = math.radians(start + 90.0 * i / n)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return [pts]


def xf(polys, s, dy=0.0):
    return [[(256.0 + (x - 256.0) * s, 256.0 + (y - 256.0) * s + dy) for x, y in p] for p in polys]


def coverage(polys, size, k, ss):
    cov = [0.0] * (size * size)
    prepared = []
    for p in polys:
        es = []
        n = len(p)
        for i in range(n):
            x0, y0 = p[i]
            x1, y1 = p[(i + 1) % n]
            if y0 == y1:
                continue
            if y0 > y1:
                x0, y0, x1, y1 = x1, y1, x0, y0
            es.append((y0 * k, y1 * k, x0 * k, (x1 - x0) / (y1 - y0)))
        if es:
            prepared.append((min(e[0] for e in es), max(e[1] for e in es), es))
    for sy in range(size * ss):
        y = (sy + 0.5) / ss
        spans = []
        for pmin, pmax, es in prepared:
            if y < pmin or y >= pmax:
                continue
            xs = sorted(x0 + (y - ymin) * slope for ymin, ymax, x0, slope in es if ymin <= y < ymax)
            for i in range(0, len(xs) - 1, 2):
                spans.append((xs[i], xs[i + 1]))
        if not spans:
            continue
        spans.sort()
        merged = []
        cs, ce = spans[0]
        for a, b in spans[1:]:
            if a <= ce:
                if b > ce:
                    ce = b
            else:
                merged.append((cs, ce))
                cs, ce = a, b
        merged.append((cs, ce))
        base = (sy // ss) * size
        for a, b in merged:
            a = max(a, 0.0)
            b = min(b, float(size))
            if b <= a:
                continue
            ia, ib = int(a), int(b)
            if ia == ib:
                cov[base + ia] += (b - a) / ss
            else:
                cov[base + ia] += (ia + 1 - a) / ss
                for ix in range(ia + 1, ib):
                    cov[base + ix] += 1.0 / ss
                if ib < size:
                    cov[base + ib] += (b - ib) / ss
    return cov


def grad(t):
    t = min(1.0, max(0.0, t))
    for i in range(len(STOPS) - 1):
        t0, c0 = STOPS[i]
        t1, c1 = STOPS[i + 1]
        if t <= t1:
            f = (t - t0) / (t1 - t0)
            return tuple(c0[j] + (c1[j] - c0[j]) * f for j in range(3))
    return STOPS[-1][1]


def write_png(path, size, rows):
    raw = b''.join(b'\x00' + bytes(r) for r in rows)

    def chunk(tag, data):
        body = tag + data
        return struct.pack('>I', len(data)) + body + struct.pack('>I', zlib.crc32(body) & 0xFFFFFFFF)

    png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 6, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b'')
    with open(path, 'wb') as f:
        f.write(png)


def render(name, size, rounded, gscale, ss=4):
    k = size / 512.0
    euro = coverage(xf(euro_polys(), gscale), size, k, ss)
    arrows = coverage(xf(arrow_polys(), gscale), size, k, ss)
    shadow = coverage(xf(euro_polys() + arrow_polys(), gscale, 8.0), size, k, ss)
    mask = coverage(rounded_rect(112.0), size, k, ss) if rounded else None
    lut = [grad((i + 1.0) / (2.0 * size)) for i in range(2 * size)]
    rows = []
    for y in range(size):
        row = bytearray()
        for x in range(size):
            i = y * size + x
            m = 1.0 if mask is None else min(1.0, mask[i])
            if m <= 0.0:
                row += b'\x00\x00\x00\x00'
                continue
            r, g, b = lut[x + y]
            s = min(1.0, shadow[i]) * 0.30
            r, g, b = r * (1 - s) + SHADOW[0] * s, g * (1 - s) + SHADOW[1] * s, b * (1 - s) + SHADOW[2] * s
            a = min(1.0, arrows[i]) * 0.90
            r, g, b = r * (1 - a) + WHITE[0] * a, g * (1 - a) + WHITE[1] * a, b * (1 - a) + WHITE[2] * a
            e = min(1.0, euro[i])
            r, g, b = r * (1 - e) + WHITE[0] * e, g * (1 - e) + WHITE[1] * e, b * (1 - e) + WHITE[2] * e
            row += bytes((int(r + 0.5), int(g + 0.5), int(b + 0.5), int(m * 255 + 0.5)))
        rows.append(row)
    write_png(os.path.join(OUT, name), size, rows)
    print('wrote', name)


def f2(v):
    return '%.2f' % v


def build_svg():
    e0 = pt(CX_E, CY_E, R_E, 45.0)
    e1 = pt(CX_E, CY_E, R_E, 315.0)
    euro = '<path d="M%s %sA%s %s 0 1 0 %s %s" stroke-width="%s"/>' % (f2(e0[0]), f2(e0[1]), f2(R_E), f2(R_E), f2(e1[0]), f2(e1[1]), f2(SW_E))
    bars = ''.join('<line x1="%s" y1="%s" x2="%s" y2="%s"/>' % (f2(BAR_X0), f2(CY_E + dy), f2(BAR_X1), f2(CY_E + dy)) for dy in BAR_DY)
    euro += '<g stroke-width="%s">%s</g>' % (f2(BAR_R * 2), bars)
    arrows = ''
    for a0, a1 in ARROWS:
        s = pt(256.0, 256.0, RA, a0)
        e = pt(256.0, 256.0, RA, a1)
        h = head(a1)
        arrows += '<path d="M%s %sA%s %s 0 0 1 %s %s" stroke-width="%s"/>' % (f2(s[0]), f2(s[1]), f2(RA), f2(RA), f2(e[0]), f2(e[1]), f2(SWA))
        arrows += '<path d="M%s %sL%s %sL%s %sZ" fill="currentColor" stroke="none"/>' % (f2(h[0][0]), f2(h[0][1]), f2(h[1][0]), f2(h[1][1]), f2(h[2][0]), f2(h[2][1]))
    stops = ''.join('<stop offset="%s" stop-color="#%02x%02x%02x"/>' % (t, c[0], c[1], c[2]) for t, c in STOPS)
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">'
        '<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">' + stops + '</linearGradient>'
        '<g id="g" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">' + euro + '<g opacity=".9">' + arrows + '</g></g></defs>'
        '<rect width="512" height="512" rx="112" fill="url(#bg)"/>'
        '<use href="#g" color="#052e3a" opacity=".3" transform="translate(0 8)"/>'
        '<use href="#g" color="#f4fffa"/>'
        '</svg>\n'
    )


svg = build_svg()
for fname in ('icon.svg', 'favicon.svg'):
    with open(os.path.join(OUT, fname), 'w') as fh:
        fh.write(svg)
    print('wrote', fname)

render('favicon-32.png', 32, True, 1.06, 8)
render('apple-touch-icon.png', 180, False, 0.90)
render('icon-192.png', 192, True, 1.0)
render('icon-512.png', 512, True, 1.0)
render('icon-maskable-512.png', 512, False, 0.78)
print('Icons done')
