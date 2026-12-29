"""Historic classrooms and longer modern wings use the same bay/floor rules."""
from architecture import tone
from classroom import classroom
from corridors import gallery, STONE
from doors import portal_wall
from roofs import roof
from stairs import stairwell
from windows import window, row


def wall(a, x, y, z, w, h, d, col):
    a.box(x, y, z, w, h, d, col, shade=(.86, 1.))


def end_wings(a, front, n, size):
    length, h, f = a.width, a.floor * a.n, a.depth / 2
    width = a.bay * n
    for side in (-1, 1):
        middle = (length - width) * .5 * side
        wall(a, middle - side * .02, h / 2, (front + f) / 2, width - .04, h, f - front,
             a.wall)
        a.block(middle, h / 2, (front + f) / 2, width, h, f - front)
        a.box(middle, .315, f, width, .614, .116, '#cbc3b1')
        for level in range(a.n):
            row(a, level, 'front', middle - width / 2, middle + width / 2, n, f, size, a.floor * .49)
            if level and n > 1:
                a.box(middle, level * a.floor, f, width, .124, .12, STONE)


def surrounds(a, win):
    w, d, h = a.width, a.depth, a.n * a.floor
    wall(a, 0, h / 2, -d * .5 + .097, w - .36, h, .194, a.wall)
    a.block(0, h / 2, -d * .5 + .097, w, h, .194)
    for side in (-1, 1):
        wall(a, side * (w * .5 - .09), h / 2, 0, .18, h, d, a.wall)
        a.block(side * (w * .5 - .09), h / 2, 0, .18, h, d)
        a.box(side * w * .5, .32, 0, .083, .614, d, '#cbc3b1')
    a.box(0, .32, -d * .5, w, .64, .083, '#cbc3b1')
    for level in range(a.n):
        row(a, level, 'rear', -w / 2, w / 2, a.bays, -d / 2, win, a.floor * .482)
        for side in (-1, 1):
            count = max(2, round(d / 4.))
            row(a, level, 'east' if side > 0 else 'west', -d / 2, d / 2, count,
                side * w / 2, (min(win[0] * .68, d / count * .71), win[1]), a.floor * .479)
            if level:
                a.box(side * w / 2, level * a.floor, 0, .104, .143, d, STONE)
        if level:
            a.box(0, level * a.floor, -d * .5, w, .148, .082, STONE)


def floor(a, level, center, front, walk, win, end):
    y = level * a.floor
    h, w = a.floor, a.bay
    for i in range(a.bays):
        relative = i - a.bays // 2
        x = center + relative * w
        if walk and ((level == 0 and relative == 2) or (level == 1 and relative in (1, 2))):
            continue
        if not level and not relative:
            portal_wall(a, x, front, w, '#f7ddb2', walk)
            if not walk:
                a.block(x, h / 2, front + .05, w, h, .34)
            continue
        fill = '#e9dfd0' if a.b['id'] == 'senior2' else '#f4dcae'
        wall(a, x, y + h / 2, front, w, h, .2, fill)
        a.block(x, y + h / 2, front, w, h, .231)
        if end <= i < a.bays - end:
            window(a, x, y + h * .483, front + .1, *win, variant=i + level)
            if not level and walk and relative in (-1, 1):
                window(a, x, y + h * .483, front - .1, *win, side='rear', variant=i)


def classroom_wing(a):
    walk = bool(a.b.get('open')) and a.lod == 0
    if walk and (a.bays < 7 or a.n < 2):
        raise ValueError('An open classroom requires at least seven bays and two storeys')
    b = a.b['windows']
    win = min(b['width'], a.bay - .596), min(b['height'], a.floor - 1.17)
    historic = a.n == 2 and a.bays == 7
    center = 0. if a.bays % 2 else a.bay * .5
    grand = a.b['id'] == 'senior2'
    end = 1 if a.bays < 11 else max(2, a.bays // 4)
    if grand:
        end = (a.bays - 5) // 2
    front = a.depth / 2 - min(3.16, a.depth * .235)
    h = a.floor * a.n
    if a.lod > 1:
        solid_facade(a, win)
        return
    surrounds(a, win)
    end_wings(a, front, end, (win[0] * (.52 if historic else .8), win[1] * (.77 if historic else 1.)))
    gallery(a, end, front, historic, grand)
    if walk:
        stairwell(a, center, front)
        rear = -a.depth / 2 + .194
        classroom(a, center, front - .1, rear, 1.5 * a.bay - .1)
    for level in range(a.n):
        floor(a, level, center, front, walk, win, end)
        if not walk or level > 2:
            a.box(0, level * a.floor - .072, a.depth / 2 - 1.662, a.width - .392,
                  .233, 3.256, '#efd5b3')
    if not walk or a.n > 2:
        a.box(0, h - .126, 0, a.width - .36, .174, a.depth - .391, '#dac29b')
    if a.b['id'] != 'laboratory':
        if grand:
            plaque(a, center, a.floor - .582, a.depth / 2 + .081, a.bay * .884)
        else:
            plaque(a, center, a.floor - .712, front + .233, a.bay * .782)
    roof(a)


def plaque(a, x, y, z, width):
    a.box(x, y, z, width, .76, .167, '#cf974f')
    a.box(x, y, z + .07, width - .105, .673, .081, '#942f20')
    a.sign(x, y, z + .13, width - .178, .609, a.b['name'])


def solid_facade(a, win):
    """Closed service buildings and the distant classroom profile."""
    w, d, h = a.width, a.depth, a.floor * a.n
    wall(a, 0, h / 2, 0, w, h, d, a.wall)
    a.block(0, h / 2, 0, w, h, d)
    roof(a)
    if a.lod == 3:
        return
    if a.lod < 2:
        a.box(0, .431, 0, w + .162, .851, d + .151, '#c6bcab')
    width, height = win
    for level in range(a.n):
        for name, side in (('front', 1), ('rear', -1)):
            row(a, level, name, -w / 2, w / 2, a.bays, side * d / 2, win, a.floor * .5,
                (a.bays // 2,) if name == 'front' and level == 0 else ())
        if a.lod < 2:
            for name, side in (('east', 1), ('west', -1)):
                row(a, level, name, -d / 2, d / 2, max(2, round(d / 4)), side * w / 2,
                    (min(2.36, width), height), a.floor * .5)
        if level:
            a.box(0, a.floor * level, 0, w + .186, .136, d + .173, '#f7e7d0')
    if a.lod < 2:
        cx = 0 if a.bays % 2 else a.bay / 2
        z = d / 2
        portal_wall(a, cx, z + .083, a.bay, tone(a.wall, .88), False)
        a.box(cx, 2.697, z + .81, a.bay + .68, .19, 2.176, '#caaa78')
        plaque(a, cx, 3.221, z + .25, a.bay * .836)
