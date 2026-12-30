"""First-floor reading room. The red front and vertical lettering follow the
exterior reference. Room dimensions and the placement of the stacks are estimates.
"""
from math import cos, hypot, pi, sin
from random import Random

from doors import door
from windows import row

FLOOR = .32
OAK = '#99532f'
DARK = '#5b3223'
HONEY = '#c58246'
IVORY = '#fff0d5'
WHITE = '#eeeade'
TEAL = '#1d655d'
FRAME = '#52584f'
SPINES = ('#9d4332', '#437c85', '#f4e2b5', '#bc7548', '#3b5066', '#d1aa6e', '#a7b799')


def lettering(a, x, front):
    """Original strokes in a 16-unit square. Silver faces and darker returns."""
    glyphs = (
        # 图
        (((1, 1), (1, 15), (15, 15), (15, 1), (1, 1)),
         ((7, 2.6), (5.5, 4.6), (3.6, 6)), ((6, 3.9), (11, 3.9), (8.2, 6.8), (3.1, 9)),
         ((5.8, 4.5), (9.8, 7.3), (13, 8.2)), ((6.6, 9), (9.7, 10.4)), ((5.7, 11.5), (10.5, 13))),
        # 书
        (((3, 4), (10, 3.8), (9.3, 8)), ((1, 8.4), (13.5, 7.8), (12.9, 12.5), (11.6, 13.4), (9.5, 12)),
         ((6.3, 1), (6.3, 15.3)), ((11, 1.6), (13.5, 3.4))),
        # 馆
        (((3.3, 1.3), (2.3, 4.3), (.7, 7.1)), ((2.4, 4.1), (5.4, 4.1), (4.7, 6.2)),
         ((3.1, 6.6), (3.1, 14), (5.6, 11.8)), ((10, .9), (10.7, 2.3)),
         ((6.7, 3.2), (6.5, 5.4)), ((6.7, 3.5), (15.3, 3.3), (14.9, 5.2)),
         ((8.2, 5.9), (8.2, 15.2)), ((8.3, 6), (13.5, 5.9), (13.4, 8.8), (8.2, 8.8)),
         ((8.2, 11), (14.5, 10.9), (14.5, 15.2)), ((8.2, 14.5), (14.4, 14.5))),
    )
    for i, glyph in enumerate(glyphs):
        for stroke in glyph:
            for (u, v), (s, t) in zip(stroke, stroke[1:]):
                length = hypot(s-u, t-v)
                dx, dy = (s-u)/length, (v-t)/length
                pts = []
                for d in (.016, .139):
                    for px, py, end, side in ((u,v,-1,1), (s,t,1,1), (s,t,1,-1), (u,v,-1,-1)):
                        pts.append((x+(px-8+.29*end*dx+.53*side*dy)*.136,
                                    13.47-i*3.55+(8-py+.29*end*dy-.53*side*dx)*.125, front+d))
                a.shape(pts, [(4,5,6,7), (0,1,5,4), (1,2,6,5), (2,3,7,6), (3,0,4,7)],
                        '#f5fdff', [.34]*4+[.94, .94, 1., 1.])


def bay(a, index, sign):
    """Single-sided glazing leaves the outside visible from a reading desk."""
    x, z, w = index*a.bay, sign*(a.depth/2-.11), a.bay
    entrance = index == 0 and sign == 1
    width = 1.74 if entrance else 3.17
    low = FLOOR if entrance else 1.115
    top = FLOOR+2.42 if entrance else 3.33
    for s in (-1, 1):
        xx = x+s*(w+width)/4
        a.box(xx, 2, z, (w-width)/2, 4, .22, a.wall)
        a.interior.box(xx, 2, z-sign*.124, (w-width)/2, 4, .032, IVORY, omit='base top')
        if entrance:
            a.block(xx, 2, z, (w-width)/2, 4, .22)
    a.box(x, (4+top)/2, z, width, 4-top, .22, a.wall)
    a.interior.box(x, (4+top)/2, z-sign*.124, width, 4-top, .032, IVORY)
    if entrance:
        a.block(x, (4+top)/2, z, width, 4-top, .22)
        door(a, x, FLOOR, z)
        return
    a.block(x, 2, z, w, 4, .22)
    a.box(x, low/2, z, width, low, .22, a.wall)
    a.interior.box(x, low/2, z-sign*.124, width, low, .032, IVORY)
    a.box(x, (low+top)/2, z, width, top-low, .028, '#709bab', glass=True,
          omit='top base left right '+('back' if sign > 0 else 'front'))
    for i in range(-2, 3):
        a.box(x+i*width/4, (low+top)/2, z, .055, top-low, .161, FRAME)
    for y in (low, top-.49, top):
        a.box(x, y, z, width+.1, .072, .245, WHITE)
    a.interior.box(x, top+.084, z-sign*.21, width+.54, .084, .11, DARK)
    for s in (-1, 1):
        for i in range(5):
            a.interior.box(x+s*(1.704-.119*i), 2.179, z-sign*(.215+.039*(i%2)),
                           .125, 2.334, .067, TEAL if i%2 else '#377a6e', shade=(.74, 1.))


def shell(a):
    w, d, h = a.width, a.depth, a.floor*a.n
    f = d/2
    a.box(0, h+.18, 0, w, .36, d, a.wall)
    a.box(0, h+.431, 0, w+.3, .153, d+.31, a.tiles)
    a.box(6, h+1.45, -1.81, 12.4, 1.94, 6.9, a.wall)
    a.box(6, h+2.51, -1.81, 12.7, .18, 7.2, a.tiles)
    if a.lod:
        a.box(0, h/2, 0, w, h, d, a.wall)
    else:
        # A seven-bay ground-floor room with closed stacks beyond the side partitions.
        middle = 7*a.bay
        wing = (w-middle)/2
        a.box(0, (h+4)/2, 0, w, h-4, d, a.wall)
        a.block(0, (h+4)/2, 0, w, h-4, d)
        for s in (-1, 1):
            x = s*(w-wing)/2
            a.box(x, 2, 0, wing, 4, d, a.wall)
            a.block(x, 2, 0, wing, 4, d)
            a.interior.box(s*(middle/2-.03), 2, 0, .06, 4, d, IVORY)
            for i in range(-3, 4):
                bay(a, i, s)
        a.interior.box(0, FLOOR/2, 0, middle, FLOOR, d, '#e6c996', omit='base')
        a.block(0, FLOOR/2, 0, middle, FLOOR, d)
        a.interior.box(0, 3.955, 0, middle, .09, d-.48, WHITE, omit='top')
        for i in range(2):
            y = .16*(2-i)
            z = f+.285+i*.57
            a.box(0, y/2, z, 5.48, y, .57, '#ddd8c6', omit='base')
            a.block(0, y/2, z, 5.48, y, .57)
        a.meta['ramps'].append(dict(x=0, z=f+.57, w=5.48, d=1.14, axis='z', **{'from':FLOOR, 'to':0.}))
    if a.lod == 3:
        return
    size = a.b['windows']['width'], a.b['windows']['height']
    # Keep the west end of the brick facade uninterrupted behind the silver letters.
    for level in range(a.n):
        ground = level == 0
        for side, s in [('front',1), ('rear',-1)]:
            omit = {0,1,2} if s > 0 else set()
            if ground:
                omit.update(range(3,10) if not a.lod else [6] if s > 0 else [])
            row(a, level, side, -w/2, w/2, a.bays, s*f, size, 2.05, omit)
        if a.lod < 2:
            for side, s in [('west',-1), ('east',1)]:
                row(a, level, side, -f, f, 5, s*w/2, (2.2,1.8), 2.04)
    a.box(0, 3.318, f+.985, 6.366, .287, 2.215, WHITE)
    a.box(0, 3.381, f+2.101, 6.393, .078, .042, '#a5afaa')
    if a.lod:
        a.box(0, 1.54, f+.018, 1.89, 2.908, .079, '#40535b')
    if a.lod < 2:
        lettering(a, -23.23, f)
        for x in (-2.68, 2.68):
            a.box(x, 1.599, f+1.65, .261, 3.18, .261, WHITE)
            a.block(x, 1.599, f+1.65, .261, 3.18, .261)
            a.box(x, .31, f+1.65, .391, .62, .391, '#aca99c')
        a.box(0, 3.141, f+1.05, 1.732, .071, .235, '#fff6d9')


def bookshelf(a, x, z, rng):
    m = a.interior
    a.block(x, 1.445, z, .72, 2.25, 3.92)
    m.box(x, 1.439, z, .052, 2.231, 3.85, DARK)
    for side in (-1, 1):
        m.box(x, 1.446, z+side*1.93, .72, 2.247, .061, OAK, shade=(.63, 1.))
        m.box(x, 1.802, z+side*1.967, .384, .235, .02, '#f3d59d')
        for i in range(4):
            m.box(x-.018*i, 1.867-.041*i, z+side*1.982, .271-.036*i, .016, .01, DARK)
    for level in range(7):
        y = .414+level*.351
        m.box(x, y, z, .72, .042, 3.87, HONEY, omit='front back')
        if level == 6:
            continue
        # Only the spine faces are needed. Shelves and bookends close the gaps.
        for side in (-1, 1):
            u = x+side*.319
            for j in range(35):
                zz = z+(j-17)*.107
                h = .22+.091*rng.random()
                col = rng.choice(SPINES)
                omit = 'top base front back '+('left' if side > 0 else 'right')
                m.box(u, y+.022+h/2, zz, .014, h, .1, col, omit=omit, shade=(.62, 1.))
                if j%3 == 0:
                    m.box(u+side*.009, y+.096, zz, .014, .034, .1, WHITE, omit=omit)


def light_patch(a, x, z, y, width, depth, color):
    """Clip the diagonal window bands to the floor or the top of a table."""
    back, front = max(-1.97, z-depth/2), min(9.42, z+depth/2)
    if back >= front:
        return
    for j in (-3, -2, -1, 1, 2, 3):
        for k in range(-1, 2):
            u = j*a.bay + k*.789 + .544*(a.depth/2-z)
            if abs(u-x) > width/2+.372+.272*depth:
                continue
            points = [(u+.544*(z-v)+s*.372, y, v) for v,s in
                      ((front,-1), (front,1), (back,1), (back,-1))]
            for edge, side in [(x-width/2, 1), (x+width/2, -1)]:
                clipped = []
                for p, q in zip(points, points[1:]+points[:1]):
                    if side*(p[0]-edge) >= 0:
                        clipped.append(p)
                    if (p[0]-edge)*(q[0]-edge) < 0:
                        v = p[2]+(edge-p[0])*(q[2]-p[2])/(q[0]-p[0])
                        clipped.append((edge,y,v))
                points = clipped
            if len(points) < 3:
                continue
            a.interior.shape(points, [tuple(range(len(points)))], color,
                             [.885+.012*p[2] for p in points])


def reading_table(a, x, z, index):
    m = a.interior
    m.box(x, 1.056, z, 3.15, .103, 1.19, HONEY, shade=(.65,1.))
    light_patch(a,x,z,1.112,3.15,1.19,'#ffcf70')
    m.box(x,.338,z,3.143,.009,1.242,'#b88c5c',omit='base front back left right')
    m.box(x, .886, z, 2.89, .245, .106, '#c3c4a2')
    a.block(x, .705, z, 3.15, .77, 1.19)
    for s in (-1, 1):
        px = x+s*1.311
        m.box(px, .65, z, .153, .656, .913, '#b8baa9')
        m.box(px, .372, z, .258, .104, 1.027, '#d2c9ad')
        for t in (-1, 1):
            cx, cz = x+t*.759, z+s*.908
            a.block(cx, .838, cz, .499, 1.03, .531)
            a.meta['seats'].append(dict(x=cx,y=.797,z=cz,yaw=0 if s>0 else pi))
            m.box(cx, .766, cz, .466, .076, .441, OAK)
            m.box(cx, .339, cz, .495, .008, .448, '#b78b61', omit='base front back left right')
            for q in (-1, 1):
                for edge in (-1, 1):
                    m.box(cx+q*.19, .535, cz+edge*.169, .05, .431, .051, DARK, omit='base top')
                m.box(cx+q*.194, 1.025, cz+s*.19, .051, .616, .05, DARK, omit='base top')
            for j in range(-2, 3):
                m.box(cx+j*.062, 1.031, cz+s*.19, .025, .482, .037, OAK, omit='base top')
            m.box(cx, 1.292, cz+s*.19, .453, .119, .061, OAK, shade=(.58,1.21))
            m.box(cx, 1.301, cz+s*.223, .099, .044, .009, '#cfaa73')
    if index%2:
        for dx, colour in [(-.561,'#446279'), (.333, '#9a4032')]:
            m.box(x+dx, 1.137, z, .334, .047, .236, colour)
            m.box(x+dx, 1.165, z, .316, .019, .216, WHITE)


def reading_room(a):
    m = a.interior
    rng = Random(76)
    a.meta['seats'] = []
    for side in (-1, 1):
        for x in (1.72, 4.661, 8.683, 12.659):
            bookshelf(a,side*x,-5.745,rng)
        # Cream crossbeams, square piers with dark wood lower panels and sconces.
        px = side*6.7
        m.box(px,3.733,0,.414,.328,20.538,IVORY)
        for z in (-8.75,-2.139,2.45,7.22):
            m.box(px,2.01,z,.348,3.37,.348,IVORY)
            a.block(px,2.01,z,.348,3.37,.348)
            m.box(px,1.008,z,.378,1.362,.378,DARK)
            m.box(px,2.764,z+.2,.171,.243,.096,'#dcc899')
            m.box(px,2.866,z+.259,.228,.135,.168,'#fff5c2')
        for i,x in enumerate((3.74,10.563)):
            for j,z in enumerate((.163,4.912)):
                reading_table(a,x*side,z,i+j)
            for z in (-3.06,4.92):
                m.box(side*x,3.578,z,.044,.743,.044,FRAME)
                m.box(side*x,3.206,z,.212,.111,.212,'#817866')
                for k in range(3):
                    theta = k*2*pi/3
                    m.beam((side*x,3.195,z),(side*x+1.013*cos(theta),3.195,z+1.013*sin(theta)),
                           .157,.032,'#ac916b')
    # Preserve dark grout beneath the warm light along the windows.
    for i in range(-14,15):
        for j in range(-9,10):
            px,pz=1.05*i,1.04*j
            color = '#e9c68f' if (i+j)%2 else '#e1be85'
            m.box(px,FLOOR+.002,pz,1.042,.004,1.032,color,omit='base front back left right')
            light_patch(a,px,pz,FLOOR+.009,1.042,1.032,'#fff1ab')


def library(a):
    shell(a)
    if not a.lod:
        reading_room(a)
