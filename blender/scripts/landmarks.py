"""Yixian Hall. Symmetric return stairs, moon arch, red portico and blue roof."""
from math import ceil, pi, cos, sin
from corridors import rail
from roofs import hip_roof
from teaching import plaque, solid_facade
from windows import window, row

STONE = '#dbd0c0'
POST = '#a52e27'


def stone_stair(a, x0, x1, y0, y1, z, depth):
    steps = ceil((y1 - y0) / .176)
    for i in range(steps):
        cx = x0 + (x1 - x0) * ((i + .5) / steps)
        h = y0 + (y1 - y0) * (i + 1) / steps
        a.box(cx, h * .5, z, abs(x1 - x0) / steps, h, depth, STONE, omit='base')
    a.meta['ramps'].append({'x': (x0 + x1) / 2, 'z': z, 'w': abs(x1 - x0), 'd': depth,
                            'from': y0 if x0 < x1 else y1, 'to': y1 if x0 < x1 else y0, 'axis': 'x'})
    for iz in (-1, 1):
        edge = z + iz * (depth * .5 - .118)
        for h, thick in ((.943, .14), (.321, .468)):
            a.beam((x0, y0 + h, edge), (x1, y1 + h, edge), .19, thick, STONE)
        for i in range(7):
            a.box(x0 + (x1 - x0) * i / 6, y0 + (y1 - y0) * i / 6 + .547, edge,
                  .118, .914, .142, STONE)
        a.block((x0 + x1) / 2, (y1 + 1.) / 2, edge, abs(x1 - x0), y1 + 1., .22)


def landing(a, x, z, width, rise, depth):
    area = x, rise / 2, z, width, rise, depth
    a.box(*area, '#c6bcaf', shade=(.81, 1.))
    a.block(*area)
    rail(a, x, rise, z + depth / 2 - .089, width)


def fanlight(a, z, h, radius):
    center = (0., h, z)
    for i in range(16):
        t, u = pi * i / 16, pi * (i + 1) / 16
        p = (radius * cos(t), h + radius * sin(t), z)
        q = (radius * cos(u), h + radius * sin(u), z)
        a.shape([center, p, q], [(0,1,2)], '#352f35')
        a.beam(p, q, .25, .217, STONE)
    a.box(0, h / 2, z, 2 * radius, h, .076, '#412f2b')
    for i in (-1, 1):
        a.box(i * radius, h * .5, z, .219, h, .245, STONE)
        a.box(i * .124, 1.058, z + .072, .052, .234, .067, '#af9166')


def memorial(a):
    if a.lod > 1:
        solid_facade(a, (a.bay * .61, a.floor * .516))
        return
    w, d, h, f = a.width, a.depth, a.floor * a.n, a.floor
    front = d / 2
    a.box(0, h * .5, 0, w, h, d, a.wall, shade=(.762, 1.))
    a.block(0, h * .5, 0, w, h, d)
    a.box(0, f / 2, 0, w + .131, f, d + .117, '#c4bcb4')
    for j in range(a.n):
        row(a, j, 'rear', -w / 2, w / 2, a.bays, -front - .064, (a.bay * .636, f * .519), f * .49)
        for sign in (-1, 1):
            row(a, j, 'west' if sign < 0 else 'east', -front, front, 5,
                sign * (w / 2 + .07), (2.031, f * .611), f * .481)
            if j:
                for i, size in ((.202, .138), (.391, .069)):
                    window(a, sign * w * i, (j + .483) * f, front, size * w, f * .59)
    for i in (-.31, -.112, .112, .31):
        a.box(w * i, h * .529, front + .199, .593, h * .926, .563, POST)
        a.box(w * i, h - .924, front + .199, .816, .25, .778, '#daa574')
    hip_roof(a, 0, h, 0, w, d, a.b['roof']['height'], a.tiles, wood='#983e2e', eave=1.76)
    # A projecting entrance porch above the upper stone balcony.
    hip_roof(a, 0, f * 2.105, front + 1.48, 7.17, 2.88, f * .357,
             a.tiles, wood='#923d32', ridge=.52)
    a.box(0, f + 1.515, front + .1, 3.188, 3.03, .235, '#583426')
    a.box(0, f + 1.835, front + .231, 2.74, 1.68, .065, '#577283', glass=True)
    plaque(a, 0, f + 3.54, front + .325, 2.86)
    landing(a, 0, front + 1.559, 5.3, f, 3.)
    fanlight(a, front + 3.125, f * .461, 1.159)
    for sign in (-1, 1):
        landing(a, sign * 9.273, front + 2.996, 2.646, f / 2, 5.86)
        stone_stair(a, sign * 2.65, sign * 7.95, 0., f / 2, front + 4.471, 2.893)
        stone_stair(a, sign * 7.95, sign * 2.65, f / 2, f, front + 1.551, 2.893)
        a.box(sign * 10.5, f / 2 + .487, front + 2.996, .172, .973, 5.84, STONE)
        a.block(sign * 10.5, f / 2 + .487, front + 2.996, .172, .973, 5.84)
        a.box(sign * 3.03, 1.56 * f, front + 2.128, .428, f, .43, POST)
        a.block(sign * 3.03, 1.56 * f, front + 2.128, .428, f, .43)
