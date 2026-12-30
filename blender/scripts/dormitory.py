"""Five-storey hall of residence. The room fit-out streams independently in Three.js."""
from architecture import Batch

TILE = '#e6dfcf'
WHITE = '#faf4e6'
GREEN = '#236459'
GLASS = '#427a83'
STEEL = '#aabeca'
SHADE = '#545961'
INK = '#344765'


def solid(a, x, y, z, w, h, d, color):
    a.box(x, y, z, w, h, d, color, shade=(.76, 1.))
    a.block(x, y, z, w, h, d)


def leaf(a, x, y, z, moving):
    """A slatted stainless-steel door and solid bottom plate, hinged left."""
    width, height = 1.30, 2.37
    left = x - width / 2
    if moving:
        name = 'INT_door_dorm'
        a.meta['doors'].append(dict(name=name, x=left, y=y, z=z, w=width, h=height))
        metal = Batch(name, (left, y, z))
        a.extras.append(metal)
        x, y, z = width / 2, 0, 0
    else:
        metal = a
        metal.box(x, y + height / 2, z - .028, width, height, .055, SHADE)
    metal.box(x, y + .51, z + .03, width, 1.02, .07, STEEL)
    if a.lod:
        return
    for side in (-1, 1):
        metal.box(x + side * .619, y + 1.19, z + .044, .063, 2.38, .09, '#d4dad7')
    for k in range(1, 8):
        metal.box(x + (k - 4) * .15, y + 1.66, z + .06, .038, 1.32, .048, '#ccd3ce')
    for h in [1.01, 2.32]:
        metal.box(x, y + h, z + .08, width, .079, .07, '#d9dfda')
    metal.box(x + .47, y + .86, z + .147, .038, .28, .05, '#60706e')


def gallery_wall(a, x, y, z, open_room):
    b = a.bay
    if open_room:
        for sign in (-1, 1):
            width = (b - 1.32) / 2
            solid(a, x + sign * (.66 + width / 2), y + 1.65, z, width, 3.31, .18, a.wall)
        solid(a, x, y + 2.865, z, 1.32, .89, .18, a.wall)
        a.sign(x, y + 2.61, z + .124, .73, .22, '宿舍 · 3F', GREEN, WHITE)
    else:
        solid(a, x, y + 1.65, z, b, 3.32, .18, a.wall)
    if a.lod >= 2:
        return
    leaf(a, x, y, z + .103, open_room)
    if not open_room:
        a.box(x, y + 2.61, z + .105, .49, .2, .032, GREEN)
    for side in (-1, 1):
        cx = x + side * 1.34
        w, h = a.b['windows']['width'], a.b['windows']['height']
        a.box(cx, y + 1.71, z + .121, w + .13, h + .13, .085, GREEN)
        a.box(cx, y + 1.71, z + .173, w, h, .022, GLASS, glass=True)
        if a.lod == 0:
            a.box(cx, y + 1.71, z + .20, .043, h, .047, GREEN)
            a.box(cx, y + 2.05, z + .20, w, .052, .05, GREEN)
            a.box(cx, y + .95, z + .14, w + .20, .068, .255, WHITE)
            if open_room:
                a.box(cx, y + 1.71, z - .12, w + .1, h + .1, .087, GREEN)
                a.box(cx, y + 1.71, z - .17, w, h, .025, GLASS, glass=True)
                a.box(cx, y + 1.71, z - .19, .054, h, .042, GREEN)


def washing(a, cx, y, i, floor):
    """Hangers on the outer edge of the open gallery, away from the walking line."""
    a.box(cx, y + 3.05, 6.07, a.bay, .045, .045, STEEL)
    for j in range(5):
        x = cx + (j - 2) * .8
        z = 6.05 + .04 * (j % 2)
        color = ['#89d4eb', '#6fb6de', WHITE, '#90ccea', '#72bed7'][(j + i + floor) % 5]
        if a.lod == 1:
            a.box(x, y + 2.53, z, .49, .73, .04, color, omit='top base left right')
            continue
        if (i + j + 2 * floor) % 6:
            a.box(x, y + 2.51, z, .445, .695, .072, color, shade=(.74, 1.))
            for s in (-1, 1):
                a.beam((x + s * .192, y + 2.795, z), (x + s * .32, y + 2.666, z), .101, .175, color)
            a.box(x, y + 2.85, z, .154, .033, .09, WHITE)
        else:
            for s in (-1, 1):
                a.box(x + s * .112, y + 2.37, z, .195, .96, .084, INK)
        a.box(x, y + 2.96, z, .017, .21, .021, STEEL)
        for s in (-1, 1):
            a.beam((x, y + 2.96, z), (x + s * .205, y + 2.837, z), .022, .026, STEEL)


def turn_stairs(a, sx):
    """Dogleg flights share a half landing and are vertically stacked 3.5 m apart."""
    span, run, count = 1.91, 4.0, 11
    for floor in range(a.n-1):
        y = floor * a.floor + .045
        rise = a.floor / 2
        solid(a, sx, y + rise - .10, -2.05, 4.20, .20, 2.10, TILE)
        for side in (-1, 1):
            x = sx + side
            lo = y if side == -1 else y + rise
            hi = lo + rise
            start, end = (hi, lo) if side == -1 else (lo, hi)
            a.meta['ramps'].append(dict(x=x, z=1., w=span, d=run, axis='z',
                                        **{'from':start,'to':end}))
            for j in range(count):
                z = 1 + side * ((j + .5) / count - .5) * run
                h = lo + rise * (j + 1) / count
                a.box(x, h - .105, z, span, .21, run / count, TILE, omit='left right')
                a.box(x, h - .014, z - side * (run / count - .035) / 2,
                      span, .035, .041, '#9f8a74', omit='base')
            a.beam((x, start - .19, -1), (x, end - .19, 3), span, .15, WHITE)
            for s in (-1, 1):
                rx = x + s * .88
                a.beam((rx, start + .94, -1), (rx, end + .94, 3), .058, .051, GREEN)
                for j in range(6):
                    a.box(rx, start + (end - start) * j / 5 + .47,
                          -1 + j * .8, .046, .91, .046, STEEL)
    solid(a, sx, a.n * a.floor / 2, -3.19, 4.25, a.n * a.floor, .18, WHITE)
    solid(a, sx, a.n * a.floor / 2, 1, .11, a.n * a.floor, 4, WHITE)
    # There is no downward flight at ground level, or upward flight at the top.
    solid(a, sx + 1, .56, 3., 1.97, 1.08, .13, GREEN)
    solid(a, sx - 1, (a.n - 1) * a.floor + .56, 3., 1.97, 1.08, .13, GREEN)
    for floor in range(a.n):
        y = floor * a.floor
        a.sign(sx, y + 2.92, 3.64, 1.54, .34, str(floor + 1)+' 楼', GREEN, WHITE)
        a.box(sx, y + 2.92, 3.58, 1.60, .39, .10, GREEN)
        a.box(sx, y + 3.16, 3.27, 4.2, .23, .19, WHITE)


def dormitory(a):
    cfg = a.b['residence']
    sx, half, top = cfg['stairBay'] * a.bay, a.width / 2, a.n * a.floor
    gallery = cfg['galleryZ']
    if a.lod == 3:
        a.box(0, top / 2, -1.56, a.width, top, 10.38, a.wall)
        for i in range(a.n):
            a.box(0, i * a.floor + 1.94, 3.75, a.width, 2.72, .12, '#674f4a')
            a.box(0, i * a.floor + .49, 6.43, a.width, 1.02, .29, a.wall)
            a.box(0, i * a.floor + 1.04, 6.46, a.width, .12, .38, WHITE)
        a.box(0, top + .31, 0, a.width, .65, a.depth, a.wall)
        return
    for side in (-1, 1):
        solid(a, side * (half - .095), top / 2, 0, .19, top, a.depth, a.wall)
    a.box(0, top + .25, 0, a.width, .5, a.depth, a.wall)
    for side in (-1,1):
        a.box(0, top + .57, side * 6.62, a.width, .3, .36, WHITE)
    solid(a, 0, top - .055, 0, a.width, .2, a.depth - .04, TILE)
    for floor in range(a.n):
        y = floor * a.floor + .045
        if a.lod == 0:
            for lo, hi in [(-half, sx - 2.1), (sx + 2.1, half)]:
                solid(a, (lo + hi) / 2, y - .1, 0, hi - lo - .02, .2, a.depth - .04, TILE)
            solid(a, sx, y - .1, 4.89, 4.23, .2, 3.78, TILE)
        else:
            a.box(0, y - .1, 0, a.width, .2, a.depth, TILE)
        a.box(0, y - .076, 6.72, a.width, .185, .17, WHITE)
        if not a.lod:
            for k in range(-46,47):
                a.box(k*.61, y+.002, 4.96, .008, .004, 2.95, '#b4ac9d', omit='base left right front back')
            for k in range(5):
                a.box(0,y+.003,3.7+k*.6,a.width-.36,.004,.009,'#b4ac9d',omit='base left right front back')
        for i in range(-(a.bays//2),a.bays//2+1):
            x = i * a.bay
            room = i == 0 and floor + 1 == cfg['roomFloor'] and a.lod == 0
            stair = i == cfg['stairBay']
            if not stair or a.lod:
                gallery_wall(a,x,y,gallery,room)
            if not room:
                a.box(x, y + 1.63, -4.2, a.bay, 3.35, .16, '#745b53')
                a.box(x, y + .555, -6.64, a.bay, 1.17, .21, a.wall)
                if a.lod < 2:
                    a.box(x, y + 1.16, -6.66, a.bay, .12, .27, WHITE)
                    for k in range(-2,3):
                        a.box(x + k * .74, y + 1.93, -6.59, .044, 1.54, .04, STEEL)
            if a.lod < 2:
                a.box(x + 2.14, y + 1.56, 3.62, .23, 3.43, .43, a.wall)
                a.box(x, y + 3.19, 5.15, a.bay, .18, .18, WHITE)
                a.box(x, y + 3.07, 5.15, 1.23, .06, .12, '#fffde1')
                if not stair:
                    washing(a,x,y,i,floor)
            if stair and floor == 0:
                gap = cfg['entranceWidth']
                for s in (-1,1):
                    w = (a.bay - gap) / 2
                    solid(a,x + s * (gap + w) / 2,y+.48,6.38,w,.96,.24,a.wall)
                a.sign(x,2.84,6.795,3.21,.54,'学生宿舍',GREEN,WHITE)
                a.box(x,2.86,6.66,3.45,.76,.24,GREEN)
                continue
            step = .235 if (i % 2) else 0.
            solid(a,x,y+.485,6.29+step,a.bay,.97,.22,a.wall)
            a.box(x,y+1.02,6.29+step,a.bay,.135,.305,WHITE)
            if step and a.lod<2:
                a.box(x,y+.84,6.65,a.bay-.29,.39,.18,WHITE)
    if not a.lod:
        for left in (-2.2,2.2,sx-2.2,sx+2.2):
            solid(a,left,top/2,-1.65,.20,top,10.1,WHITE)
        # Closed rear rooms share a single continuous back collider per wing.
        for lo,hi in [(-half,-2.1),(2.1,half)]:
            a.block((lo+hi)/2,top/2,-6.66,hi-lo,top,.22)
        for k in range(a.n):
            if k+1!=cfg['roomFloor']:
                a.block(0,k*a.floor+1.66,-6.66,4.2,3.32,.22)
        turn_stairs(a,sx)
