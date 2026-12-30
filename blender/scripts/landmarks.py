"""Yixian Hall. Symmetric return stairs, moon arch, red portico and blue roof."""
from math import ceil, pi, cos, sin
from corridors import rail
from roofs import hip_roof
from teaching import solid_facade
from planetarium import band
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


def post(a, x, z, bottom, top, radius):
    """Turned vermilion column with a stone shoe and a gilded neck ring."""
    count = 16 if not a.lod else 8
    section = [(bottom,1.28,STONE), (bottom+.136,1.28,STONE),
               (bottom+.188,1.,STONE), (top-.29,.94,POST),
               (top-.21,.96,'#cd9d5c'), (top-.139,1.18,POST), (top,1.18,POST)]
    for (y,r,_),(v,s,color) in zip(section,section[1:]):
        band(a,(r*radius,y),(s*radius,v),count,color,center=(x,z),tint=(.73,1.))


def tablet(a, y, z):
    """Vertical 逸仙堂 plaque. The glyphs are drawn from simple stroke segments
    so the small hanging board remains legible independently of system fonts."""
    gold = '#ffd780'
    a.box(0,y,z,.662,1.682,.126,'#c78b50')
    a.box(0,y,z+.067,.566,1.589,.035,'#752b1f')
    glyphs = (
        # 逸
        (((2,2),(4,4)), ((1,7),(4,7),(4,12),(1,15)),
         ((4,12),(7,14),(15,14)), ((10,1),(6,5)),
         ((9,2),(14,2),(11,5)), ((7,5),(14,5),(14,8),(7,8),(7,5)),
         ((10,5),(10,8),(9,10),(6,12)), ((11,8),(11,12),(15,12),(15,10)),
         ((13,9),(14,10))),
        # 仙
        (((6,1),(4,5),(1,8)), ((4,5),(4,15)), ((11,1),(11,13)),
         ((7,6),(7,13),(15,13)), ((15,5),(15,15))),
        # 堂
        (((3,1),(5,4)), ((8,0),(8,4)), ((13,1),(11,4)),
         ((1,7),(1,4),(15,4),(15,7)), ((5,6),(11,6),(11,9),(5,9),(5,6)),
         ((8,9),(8,15)), ((3,12),(13,12)), ((1,15),(15,15))),
    )
    for row_idx, glyph in enumerate(glyphs):
        for line in glyph:
            for (u,v),(s,t) in zip(line,line[1:]):
                dx,dy = s-u,t-v
                r = .58/(dx*dx+dy*dy)**.5
                pts = [((px-8+py*.044)*.029,y+(1-row_idx)*.49+(8-py)*.028,z+.092)
                       for px,py in ((u-r*dy,v+r*dx),(s-r*dy,t+r*dx),
                                     (s+r*dy,t-r*dx),(u+r*dy,v-r*dx))]
                a.shape(pts, [(0,1,2,3)], gold)


def painted_entry(a, front, y):
    """Ivory and green painted beam beneath the blue tiled canopy."""
    jade, ivory, vermilion = '#23584f', '#fcf3da', '#932922'
    z = front+2.13
    a.box(0,y-.655,z,6.58,.486,.553,ivory)
    a.box(0,y-.36,z,6.97,.159,.72,vermilion)
    a.box(0,y-.897,z,6.01,.066,.594,jade)
    for s in (-1,1):
        a.box(s*3.03,y-.508,z,.801,.421,.811,ivory)
        a.box(s*3.03,y-.284,z,1.013,.11,.969,vermilion)
        a.box(s*3.03,y-.981,z,.613,.199,.593,ivory)
        a.beam((s*3.03,y-1.24,z),(s*2.315,y-.829,z),.426,.194,ivory)
        a.box(s*1.227,y-.662,z+.288,2.15,.237,.038,jade)
        for u in (-1,1):
            a.beam((s*2.487,y-.661+u*.196,z+.294),(s*2.717,y-.661,z+.294),.04,.041,jade)
            a.beam((s*2.487,y-.661+u*.196,z+.294),(s*2.267,y-.661,z+.294),.04,.041,jade)
    tablet(a,y-.972,z+.381)
    if a.lod:
        return
    # Red radial rafters, painted tips and a bronze bell under each upturned corner.
    for j in range(-15,16):
        x = j*.278
        lift = max(0.,(abs(x)-3.12)/1.12)**2*.245
        a.beam((x*.864,y-.217,z),(x,y-.122+lift,front+3.775),.144,.121,vermilion)
        a.box(x,y-.124+lift,front+3.774,.138,.097,.047,ivory)
        a.box(x,y-.124+lift,front+3.804,.081,.063,.018,jade)
    for s in (-1,1):
        center = (s*4.106,front+3.519)
        a.box(center[0],y-.137,center[1],.023,.513,.023,'#493633')
        profile = [(.151,-.624),(.142,-.588),(.103,-.474),(.100,-.372),(.043,-.327),(0.,-.32)]
        for (r,v),(u,w) in zip(profile,profile[1:]):
            band(a,(r,y+v),(u,y+w),12,'#966f42' if r>.14 else '#3b6b64',center=center)
        a.box(center[0],y-.648,center[1],.042,.129,.042,'#c59b56')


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
        post(a, w*i, front+.199, f, h-.314, .301)
        a.box(w*i,h-.522,front+.199,.869,.301,.754,STONE)
    hip_roof(a, 0, h, 0, w, d, a.b['roof']['height'], a.tiles, wood='#983e2e', eave=1.76)
    # A projecting entrance porch above the upper stone balcony.
    hip_roof(a, 0, f * 2.105, front + 1.48, 7.17, 2.88, f * .357,
             a.tiles, wood='#923d32', ridge=.52)
    a.box(0, f + 1.515, front + .1, 3.188, 3.03, .235, '#583426')
    a.box(0, f + 1.835, front + .231, 2.74, 1.68, .065, '#577283', glass=True)
    painted_entry(a, front, f*2.105)
    landing(a, 0, front + 1.559, 5.3, f, 3.)
    fanlight(a, front + 3.125, f * .461, 1.159)
    for sign in (-1, 1):
        landing(a, sign * 9.273, front + 2.996, 2.646, f / 2, 5.86)
        stone_stair(a, sign * 2.65, sign * 7.95, 0., f / 2, front + 4.471, 2.893)
        stone_stair(a, sign * 7.95, sign * 2.65, f / 2, f, front + 1.551, 2.893)
        a.box(sign * 10.5, f / 2 + .487, front + 2.996, .172, .973, 5.84, STONE)
        a.block(sign * 10.5, f / 2 + .487, front + 2.996, .172, .973, 5.84)
        post(a, sign*3.03, front+2.128, f, f*2.105-.472, .218)
        a.block(sign * 3.03, 1.56 * f, front + 2.128, .428, f, .43)
